import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  WebSocketServer,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ChatService } from './chat.service';
import { SendMessageDto, TypingIndicatorDto } from './dto/chat.dto';

interface AuthenticatedSocket extends Socket {
  userId?: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedUsers: Map<string, string> = new Map(); // userId -> socketId
  private typingUsers: Map<string, Set<string>> = new Map(); // chatId -> Set of userIds

  constructor(
    private chatService: ChatService,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Expect token via Socket.IO auth or Authorization header
      const authToken = (client.handshake as any)?.auth?.token as string | undefined;
      const headerAuth = client.handshake.headers?.authorization as string | undefined;
      const bearer = headerAuth?.startsWith('Bearer ')
        ? headerAuth.substring('Bearer '.length)
        : undefined;

      const token = authToken || bearer;
      if (!token) {
        throw new Error('Missing auth token');
      }

      // Decode JWT and extract user ID from `sub`
      const payload: any = this.jwtService.verify(token);
      const userId = payload?.sub as string | undefined;
      if (!userId) {
        throw new Error('Invalid token payload');
      }

      client.userId = userId;
      this.connectedUsers.set(client.userId!, client.id);

      // Join user to their personal room for notifications
      client.join(`user_${client.userId}`);

      console.log(`User ${client.userId} connected to chat`);
    } catch (error) {
      console.error('WebSocket connection failed:', error);
      client.emit('error', { message: 'Unauthorized' });
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    if (client.userId) {
      this.connectedUsers.delete(client.userId);
      
      // Remove from all typing indicators
      this.typingUsers.forEach((users, chatId) => {
        if (users.has(client.userId!)) {
          users.delete(client.userId!);
          this.server.to(`chat_${chatId}`).emit('userStoppedTyping', {
            userId: client.userId!,
            chatId,
          });
        }
      });
      
      console.log(`User ${client.userId} disconnected from chat`);
    }
  }

  @SubscribeMessage('joinChat')
  handleJoinChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) {
      console.warn('⚠️ joinChat called without userId');
      return;
    }
    
    client.join(`chat_${data.chatId}`);
    console.log(`✅ User ${client.userId} joined chat room: chat_${data.chatId}`);
    console.log(`📊 Room chat_${data.chatId} now has ${this.server.sockets.adapter.rooms.get(`chat_${data.chatId}`)?.size || 0} clients`);
  }

  @SubscribeMessage('leaveChat')
  handleLeaveChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) return;
    
    client.leave(`chat_${data.chatId}`);
    
    // Remove from typing indicators for this chat
    const typingUsers = this.typingUsers.get(data.chatId);
    if (typingUsers?.has(client.userId)) {
      typingUsers.delete(client.userId);
      this.server.to(`chat_${data.chatId}`).emit('userStoppedTyping', {
        userId: client.userId,
        chatId: data.chatId,
      });
    }
    
    console.log(`User ${client.userId} left chat ${data.chatId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string; message: SendMessageDto },
  ) {
    if (!client.userId) return;

    try {
      const message = await this.chatService.sendMessage(
        data.chatId,
        client.userId,
        data.message,
      );

      // Emit to all users in the chat
      this.server.to(`chat_${data.chatId}`).emit('newMessage', message);

      // Remove sender from typing indicators
      const typingUsers = this.typingUsers.get(data.chatId);
      if (typingUsers?.has(client.userId)) {
        typingUsers.delete(client.userId);
        this.server.to(`chat_${data.chatId}`).emit('userStoppedTyping', {
          userId: client.userId,
          chatId: data.chatId,
        });
      }

      return { success: true, message };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('markMessageRead')
  async handleMarkMessageRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { messageId: string },
  ) {
    if (!client.userId) return;

    try {
      await this.chatService.markMessageAsRead(data.messageId, client.userId);
      
      // Get the message to find the chat and notify sender
      const message = await this.chatService.prisma.message.findUnique({
        where: { id: data.messageId },
        include: { chat: true },
      });

      if (message) {
        this.server.to(`chat_${message.chatId}`).emit('messageRead', {
          messageId: data.messageId,
          readBy: client.userId,
          readAt: new Date(),
        });
      }

      return { success: true };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('markChatRead')
  async handleMarkChatRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) return;

    try {
      await this.chatService.markChatAsRead(data.chatId, client.userId);
      
      this.server.to(`chat_${data.chatId}`).emit('chatRead', {
        chatId: data.chatId,
        readBy: client.userId,
        readAt: new Date(),
      });

      return { success: true };
    } catch (error) {
      client.emit('error', { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) return;

    const typingUsers = this.typingUsers.get(data.chatId) || new Set();
    typingUsers.add(client.userId);
    this.typingUsers.set(data.chatId, typingUsers);

    // Notify others in the chat (except the sender)
    client.to(`chat_${data.chatId}`).emit('userTyping', {
      userId: client.userId,
      chatId: data.chatId,
    });

    // Auto-stop typing after 3 seconds
    setTimeout(() => {
      const currentTypingUsers = this.typingUsers.get(data.chatId);
      if (currentTypingUsers?.has(client.userId!)) {
        currentTypingUsers.delete(client.userId!);
        this.server.to(`chat_${data.chatId}`).emit('userStoppedTyping', {
          userId: client.userId!,
          chatId: data.chatId,
        });
      }
    }, 3000);
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { chatId: string },
  ) {
    if (!client.userId) return;

    const typingUsers = this.typingUsers.get(data.chatId);
    if (typingUsers?.has(client.userId)) {
      typingUsers.delete(client.userId);
      this.server.to(`chat_${data.chatId}`).emit('userStoppedTyping', {
        userId: client.userId,
        chatId: data.chatId,
      });
    }
  }

  // Method to notify users about new messages (called from other parts of the app)
  notifyNewMessage(chatId: string, message: any) {
    console.log(`🔔 Broadcasting newMessage to room chat_${chatId}:`, message);
 //   console.log(`📡 Number of clients in room chat_${chatId}:`, this.server.sockets.adapter.rooms.get(`chat_${chatId}`)?.size || 0);
    this.server.to(`chat_${chatId}`).emit('newMessage', message);
  }

  // Method to check if user is online
  isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  // Method to get online users in a chat
  getOnlineUsersInChat(chatId: string): string[] {
    const room = this.server.sockets.adapter.rooms.get(`chat_${chatId}`);
    if (!room) return [];

    const onlineUsers: string[] = [];
    room.forEach(socketId => {
      const socket = this.server.sockets.sockets.get(socketId) as AuthenticatedSocket;
      if (socket?.userId) {
        onlineUsers.push(socket.userId);
      }
    });

    return onlineUsers;
  }
}
