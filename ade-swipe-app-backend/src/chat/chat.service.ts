import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { 
  SendMessageDto, 
  GetMessagesDto, 
  ChatResponseDto, 
  MessageResponseDto, 
  PaginatedMessagesResponseDto,
  MessageType,
  MessageStatus 
} from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(public prisma: PrismaService) {}

  async findOrCreateChat(participant1Id: string, participant2Id: string): Promise<ChatResponseDto> {
    console.log('findOrCreateChat called with:', { participant1Id, participant2Id });
    
    // Check if both users exist
    const [user1, user2] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: participant1Id } }),
      this.prisma.user.findUnique({ where: { id: participant2Id } })
    ]);
    
    console.log('User lookup results:', { 
      user1: user1 ? { id: user1.id, email: user1.email } : null,
      user2: user2 ? { id: user2.id, email: user2.email } : null
    });
    
    if (!user1) {
      throw new Error(`User with ID ${participant1Id} not found`);
    }
    if (!user2) {
      throw new Error(`User with ID ${participant2Id} not found`);
    }
    
    // Ensure consistent ordering (smaller ID first)
    const [firstId, secondId] = [participant1Id, participant2Id].sort();
    console.log('Sorted IDs:', { firstId, secondId });
    
    let chat = await this.prisma.chat.findUnique({
      where: {
        participant1Id_participant2Id: {
          participant1Id: firstId,
          participant2Id: secondId,
        },
      },
      include: {
        participant1: {
          select: { id: true, email: true },
        },
        participant2: {
          select: { id: true, email: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: { id: true, email: true },
            },
          },
        },
      },
    });

    if (!chat) {
      console.log('Creating new chat with:', { firstId, secondId });
      chat = await this.prisma.chat.create({
        data: {
          participant1Id: firstId,
          participant2Id: secondId,
        },
        include: {
          participant1: {
            select: { id: true, email: true },
          },
          participant2: {
            select: { id: true, email: true },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: {
              sender: {
                select: { id: true, email: true },
              },
            },
          },
        },
      });
      console.log('Chat created successfully:', { chatId: chat.id });
    } else {
      console.log('Found existing chat:', { chatId: chat.id });
    }

    const unreadCount = await this.getUnreadMessageCount(chat.id, participant1Id);

    return {
      ...chat,
      lastMessage: chat.messages[0] || null,
      unreadCount,
    };
  }

  async getUserChats(userId: string): Promise<ChatResponseDto[]> {
    const chats = await this.prisma.chat.findMany({
      where: {
        OR: [
          { participant1Id: userId },
          { participant2Id: userId },
        ],
      },
      include: {
        participant1: {
          select: { id: true, email: true },
        },
        participant2: {
          select: { id: true, email: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: {
              select: { id: true, email: true },
            },
          },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    const chatResponses = await Promise.all(
      chats.map(async (chat) => {
        const unreadCount = await this.getUnreadMessageCount(chat.id, userId);
        return {
          ...chat,
          lastMessage: chat.messages[0] || null,
          unreadCount,
        };
      })
    );

    return chatResponses;
  }

  async getMessages(chatId: string, userId: string, query: GetMessagesDto): Promise<PaginatedMessagesResponseDto> {
    // Verify user has access to this chat
    const chat = await this.prisma.chat.findFirst({
      where: {
        id: chatId,
        OR: [
          { participant1Id: userId },
          { participant2Id: userId },
        ],
      },
    });

    if (!chat) {
      throw new ForbiddenException('Access denied to this chat');
    }

    const { page = 1, limit = 50, cursor } = query;
    const skip = cursor ? 1 : (page - 1) * limit;

    const whereClause: any = { chatId };
    if (cursor) {
      whereClause.createdAt = { lt: new Date(cursor) };
    }

    const [messages, totalCount] = await Promise.all([
      this.prisma.message.findMany({
        where: whereClause,
        include: {
          sender: {
            select: { id: true, email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        skip: cursor ? skip : (page - 1) * limit,
      }),
      this.prisma.message.count({ where: { chatId } }),
    ]);

    const hasMore = messages.length > limit;
    const resultMessages = hasMore ? messages.slice(0, -1) : messages;
    const nextCursor = hasMore && resultMessages.length > 0 
      ? resultMessages[resultMessages.length - 1].createdAt.toISOString() 
      : null;

    return {
      messages: resultMessages,
      hasMore,
      nextCursor,
      totalCount,
    };
  }

  async sendMessage(chatId: string, senderId: string, data: SendMessageDto): Promise<MessageResponseDto> {
    // Verify user has access to this chat
    const chat = await this.prisma.chat.findFirst({
      where: {
        id: chatId,
        OR: [
          { participant1Id: senderId },
          { participant2Id: senderId },
        ],
      },
    });

    if (!chat) {
      throw new ForbiddenException('Access denied to this chat');
    }

    const message = await this.prisma.message.create({
      data: {
        chatId,
        senderId,
        content: data.content,
        messageType: data.messageType || MessageType.TEXT,
        attachmentUrl: data.attachmentUrl,
        status: MessageStatus.SENT,
      },
      include: {
        sender: {
          select: { id: true, email: true },
        },
      },
    });

    // Update chat's lastMessageAt
    await this.prisma.chat.update({
      where: { id: chatId },
      data: { lastMessageAt: new Date() },
    });

    return message;
  }

  async markMessageAsRead(messageId: string, userId: string): Promise<void> {
    const message = await this.prisma.message.findFirst({
      where: { id: messageId },
      include: { chat: true },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Verify user has access to this chat and is not the sender
    const hasAccess = message.chat.participant1Id === userId || message.chat.participant2Id === userId;
    if (!hasAccess || message.senderId === userId) {
      throw new ForbiddenException('Cannot mark this message as read');
    }

    await this.prisma.message.update({
      where: { id: messageId },
      data: { 
        status: MessageStatus.READ,
        readAt: new Date(),
      },
    });
  }

  async markChatAsRead(chatId: string, userId: string): Promise<void> {
    const chat = await this.prisma.chat.findFirst({
      where: {
        id: chatId,
        OR: [
          { participant1Id: userId },
          { participant2Id: userId },
        ],
      },
    });

    if (!chat) {
      throw new ForbiddenException('Access denied to this chat');
    }

    // Mark all unread messages in this chat as read
    await this.prisma.message.updateMany({
      where: {
        chatId,
        senderId: { not: userId },
        status: { in: [MessageStatus.SENT, MessageStatus.DELIVERED] },
      },
      data: {
        status: MessageStatus.READ,
        readAt: new Date(),
      },
    });
  }

  async getUnreadMessageCount(chatId: string, userId: string): Promise<number> {
    return this.prisma.message.count({
      where: {
        chatId,
        senderId: { not: userId },
        status: { in: [MessageStatus.SENT, MessageStatus.DELIVERED] },
      },
    });
  }

  async deleteMessage(messageId: string, userId: string): Promise<void> {
    const message = await this.prisma.message.findFirst({
      where: { 
        id: messageId,
        senderId: userId,
      },
    });

    if (!message) {
      throw new NotFoundException('Message not found or access denied');
    }

    await this.prisma.message.delete({
      where: { id: messageId },
    });
  }
}
