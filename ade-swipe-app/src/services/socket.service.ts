import { io, Socket } from 'socket.io-client';
import { ChatMessage, TypingIndicator } from '@/utils/types';

class SocketService {
  private socket: Socket | null = null;
  private currentUserId: string | null = null;
  private isConnected = false;
  private joinedRooms: Set<string> = new Set();

  // Event handlers
  private messageHandlers: ((message: ChatMessage) => void)[] = [];
  private typingHandlers: ((data: TypingIndicator) => void)[] = [];
  private stopTypingHandlers: ((data: TypingIndicator) => void)[] = [];
  private messageReadHandlers: ((data: { messageId: string; readBy: string; readAt: Date }) => void)[] = [];
  private chatReadHandlers: ((data: { chatId: string; readBy: string; readAt: Date }) => void)[] = [];

  connect(token: string, userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket && this.isConnected) {
        resolve();
        return;
      }

      this.currentUserId = userId;
      
      // TODO: Replace with your actual backend URL
      const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:3000';
      
      this.socket = io(`${SOCKET_URL}/chat`, {
        auth: {
          token,
        },
        transports: ['websocket'],
        autoConnect: true,
      });

      this.socket.on('connect', () => {
        console.log('WebSocket connected');
        this.isConnected = true;
        // Re-join rooms on reconnect
        this.joinedRooms.forEach((roomChatId) => {
          this.socket?.emit('joinChat', { chatId: roomChatId });
        });
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('WebSocket connection error:', error);
        this.isConnected = false;
        reject(error);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('WebSocket disconnected:', reason);
        this.isConnected = false;
      });

      // Set up event listeners
      this.setupEventListeners();

      // Connection timeout
      setTimeout(() => {
        if (!this.isConnected) {
          reject(new Error('Connection timeout'));
        }
      }, 5000);
    });
  }

  private setupEventListeners() {
    if (!this.socket) return;

    // New message received
    this.socket.on('newMessage', (message: ChatMessage) => {
      this.messageHandlers.forEach(handler => handler(message));
    });

    // User started typing
    this.socket.on('userTyping', (data: TypingIndicator) => {
      this.typingHandlers.forEach(handler => handler(data));
    });

    // User stopped typing
    this.socket.on('userStoppedTyping', (data: TypingIndicator) => {
      this.stopTypingHandlers.forEach(handler => handler(data));
    });

    // Message marked as read
    this.socket.on('messageRead', (data: { messageId: string; readBy: string; readAt: Date }) => {
      this.messageReadHandlers.forEach(handler => handler(data));
    });

    // Chat marked as read
    this.socket.on('chatRead', (data: { chatId: string; readBy: string; readAt: Date }) => {
      this.chatReadHandlers.forEach(handler => handler(data));
    });

    // Handle errors
    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.currentUserId = null;
    }
  }

  // Join a specific chat room
  joinChat(chatId: string) {
    this.joinedRooms.add(chatId);
    if (this.socket && this.isConnected) {
      this.socket.emit('joinChat', { chatId });
    }
  }

  // Leave a chat room
  leaveChat(chatId: string) {
    this.joinedRooms.delete(chatId);
    if (this.socket && this.isConnected) {
      this.socket.emit('leaveChat', { chatId });
    }
  }

  // Send a message via WebSocket (for real-time delivery)
  sendMessage(chatId: string, messageData: { content: string; messageType?: string; attachmentUrl?: string }) {
    if (this.socket && this.isConnected) {
      this.socket.emit('sendMessage', {
        chatId,
        message: messageData,
      });
    }
  }

  // Mark message as read via WebSocket
  markMessageRead(messageId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('markMessageRead', { messageId });
    }
  }

  // Mark chat as read via WebSocket
  markChatRead(chatId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('markChatRead', { chatId });
    }
  }

  // Send typing indicator
  startTyping(chatId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('typing', { chatId });
    }
  }

  // Stop typing indicator
  stopTyping(chatId: string) {
    if (this.socket && this.isConnected) {
      this.socket.emit('stopTyping', { chatId });
    }
  }

  // Event subscription methods
  onNewMessage(handler: (message: ChatMessage) => void) {
    this.messageHandlers.push(handler);
    return () => {
      this.messageHandlers = this.messageHandlers.filter(h => h !== handler);
    };
  }

  onUserTyping(handler: (data: TypingIndicator) => void) {
    this.typingHandlers.push(handler);
    return () => {
      this.typingHandlers = this.typingHandlers.filter(h => h !== handler);
    };
  }

  onUserStoppedTyping(handler: (data: TypingIndicator) => void) {
    this.stopTypingHandlers.push(handler);
    return () => {
      this.stopTypingHandlers = this.stopTypingHandlers.filter(h => h !== handler);
    };
  }

  onMessageRead(handler: (data: { messageId: string; readBy: string; readAt: Date }) => void) {
    this.messageReadHandlers.push(handler);
    return () => {
      this.messageReadHandlers = this.messageReadHandlers.filter(h => h !== handler);
    };
  }

  onChatRead(handler: (data: { chatId: string; readBy: string; readAt: Date }) => void) {
    this.chatReadHandlers.push(handler);
    return () => {
      this.chatReadHandlers = this.chatReadHandlers.filter(h => h !== handler);
    };
  }

  // Utility methods
  get connected() {
    return this.isConnected;
  }

  get userId() {
    return this.currentUserId;
  }
}

// Export singleton instance
export const socketService = new SocketService();
