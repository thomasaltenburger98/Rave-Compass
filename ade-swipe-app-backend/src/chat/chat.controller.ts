import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Param, 
  Body, 
  Query, 
  UseGuards, 
  Request,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UsePipes
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { UploadService } from './upload.service';
import { 
  SendMessageDto, 
  GetMessagesDto
} from './dto/chat.dto';
import { MessageType } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly uploadService: UploadService,
    private readonly chatGateway: ChatGateway,
  ) {}

  @Get()
  async getUserChats(@Request() req) {
    const userId = req.user.sub;
    return this.chatService.getUserChats(userId);
  }

  @Get(':participantId/create-or-find')
  async findOrCreateChat(@Request() req, @Param('participantId') participantId: string) {
    const userId = req.user.sub; 
    
    console.log('=== CHAT CREATION DEBUG START ===');
    console.log('Raw participantId from URL:', participantId);
    console.log('Current userId from JWT:', userId);
    console.log('Request headers:', JSON.stringify(req.headers, null, 2));

    // Check if participantId is a simple number/string that needs to be mapped to real user
    let actualParticipantId = participantId;
    
    // If it's a simple ID like '1', '2', etc., try to find the user by that pattern
    if (/^\d+$/.test(participantId)) {
      console.log('Simple ID detected, trying to map to real user...');
      // Get users from database for mapping (this could be cached for performance)
      try {
        const users = await this.chatService.getAllUsers();
        console.log('Available users for mapping:', users.map(u => ({ id: u.id, email: u.email })));
        
        // Map simple IDs to users based on email patterns or created order
        if (participantId === '1' && users.length > 0) actualParticipantId = users.find(u => u.email?.includes('techno'))?.id || users[0]?.id;
        else if (participantId === '2' && users.length > 1) actualParticipantId = users.find(u => u.email?.includes('trance'))?.id || users[1]?.id;
        else if (participantId === '3' && users.length > 2) actualParticipantId = users.find(u => u.email?.includes('dnb'))?.id || users[2]?.id;
        else if (participantId === '4' && users.length > 3) actualParticipantId = users.find(u => u.email?.includes('demo'))?.id || users[3]?.id;
        
        console.log(`Mapped simple ID '${participantId}' to user ID: ${actualParticipantId}`);
      } catch (error) {
        console.log('Error mapping simple ID to user:', error);
        // If mapping fails, keep original participantId
      }
    }
    
    console.log('Final actualParticipantId:', actualParticipantId);
    console.log('Chat creation request:', { userId, participantId, actualParticipantId });
    
    // Validate user is not trying to chat with themselves
    console.log('Checking if user is trying to chat with themselves:', { userId, actualParticipantId });
    if (userId === actualParticipantId) {
      console.log('ERROR: User trying to chat with themselves');
      throw new BadRequestException('Cannot create chat with yourself');
    }
    
    try {
      console.log('Calling chatService.findOrCreateChat with:', { userId, actualParticipantId });
      const result = await this.chatService.findOrCreateChat(userId, actualParticipantId);
      console.log('Chat service returned successfully:', result);
      console.log('=== CHAT CREATION DEBUG END ===');
      return result;
    } catch (error) {
      console.log('ERROR in chatService.findOrCreateChat:', error);
      console.log('Error message:', error.message);
      console.log('Error stack:', error.stack);
      if (error.message.includes('User with ID') && error.message.includes('not found')) {
        console.log('Converting to BadRequestException: Participant not found');
        throw new BadRequestException(`Participant with ID ${participantId} not found`);
      }
      console.log('Rethrowing original error');
      throw error;
    }
  }

  @Get(':chatId/messages')
  async getChatMessages(
    @Request() req,
    @Param('chatId') chatId: string,
    @Query() query: any, // Temporarily remove validation
  ) {
    const userId = req.user.sub;
    return this.chatService.getMessages(chatId, userId, query);
  }

  @Post(':chatId/messages')
  async sendMessage(
    @Request() req,
    @Param('chatId') chatId: string,
    @Body() data: any, // Temporarily remove validation
  ) {
    console.log('Send message request:', { chatId, data, body: req.body });
    const userId = req.user.sub;
    
    // Manual validation and default values
    const messageData = {
      content: data.content || '',
      messageType: data.messageType || MessageType.TEXT,
      attachmentUrl: data.attachmentUrl || undefined,
    };
    
    if (!messageData.content) {
      throw new BadRequestException('Content is required');
    }
    
    try {
      const result = await this.chatService.sendMessage(chatId, userId, messageData);
      console.log('Message sent successfully:', result);

      // Broadcast to chat participants via WebSocket for real-time updates
      try {
        // Broadcast to chat room
        this.chatGateway.notifyNewMessage(chatId, result); 
        // Additionally notify personal user rooms in case a client hasn't joined the chat room yet
        try {
          const chat = await this.chatService.prisma.chat.findUnique({
            where: { id: chatId },
            select: { participant1Id: true, participant2Id: true },
          });
          if (chat) {
            this.chatGateway.server.to(`user_${chat.participant1Id}`).emit('newMessage', result);
            this.chatGateway.server.to(`user_${chat.participant2Id}`).emit('newMessage', result);
          }
        } catch (notifyErr) {
          console.warn('Failed to emit to personal rooms:', notifyErr);
        }
      } catch (broadcastError) {
        console.warn('Failed to broadcast newMessage via gateway:', broadcastError);
      }

      return result;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }

  @Put('messages/:messageId/read')
  async markMessageAsRead(
    @Request() req,
    @Param('messageId') messageId: string,
  ) {
    const userId = req.user.sub;
    await this.chatService.markMessageAsRead(messageId, userId);
    return { success: true };
  }

  @Put(':chatId/read')
  async markChatAsRead(
    @Request() req,
    @Param('chatId') chatId: string,
  ) {
    const userId = req.user.sub;
    await this.chatService.markChatAsRead(chatId, userId);
    return { success: true };
  }

  @Get(':chatId/unread-count')
  async getUnreadCount(
    @Request() req,
    @Param('chatId') chatId: string,
  ) {
    const userId = req.user.sub;
    const count = await this.chatService.getUnreadMessageCount(chatId, userId);
    return { unreadCount: count };
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Request() req,
    @Param('messageId') messageId: string,
  ) {
    const userId = req.user.sub;
    await this.chatService.deleteMessage(messageId, userId);
    return { success: true };
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const validation = this.uploadService.validateFile(file);
    if (!validation.isValid) {
      throw new BadRequestException(validation.error);
    }

    const userId = req.user.sub;
    const result = await this.uploadService.uploadFile(file, userId);
    return result;
  }

  @Post(':chatId/messages/attachment')
  @UseInterceptors(FileInterceptor('file'))
  async sendMessageWithAttachment(
    @Request() req,
    @Param('chatId') chatId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('content') content?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const validation = this.uploadService.validateFile(file);
    if (!validation.isValid) {
      throw new BadRequestException(validation.error);
    }

    const userId = req.user.sub;
    const uploadResult = await this.uploadService.uploadFile(file, userId);
    
    // Determine message type based on file type
    let messageType: MessageType = MessageType.FILE;
    if (file.mimetype.startsWith('image/')) {
      messageType = MessageType.IMAGE;
    } else if (file.mimetype.startsWith('audio/')) {
      messageType = MessageType.AUDIO;
    }

    const messageData: SendMessageDto = {
      content: content || file.originalname,
      messageType,
      attachmentUrl: uploadResult.url,
    };

    return this.chatService.sendMessage(chatId, userId, messageData);
  }
}
