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
import { UploadService } from './upload.service';
import { 
  SendMessageDto, 
  GetMessagesDto
} from './dto/chat.dto';
import { MessageType } from '@prisma/client';

@Controller('chat')
// @UseGuards(JwtAuthGuard) // TODO: Re-enable when frontend auth is implemented
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly uploadService: UploadService,
  ) {}

  @Get()
  async getUserChats(@Request() req) {
    // TODO: Get actual user ID from auth when implemented
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    return this.chatService.getUserChats(userId);
  }

  @Get(':participantId/create-or-find')
  async findOrCreateChat(@Param('participantId') participantId: string) {
    //const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    const userId = 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID 
    

    // Map simple IDs to actual UUIDs for testing
    const userIdMap: Record<string, string> = {
      '1': 'cmfd1s0950001lwqjl5t6t3bg', // techno lover (NOT the current user)
      '2': 'cmfd1s0ay0002lwqjdfuld2j4', // trance fan
      '3': 'cmfd1s0cs0003lwqjb2d0n9fk', // dnb head
      '4': 'cmfd1s07d0000lwqj11czjf89', // demo user (fallback)
    };
    
    const actualParticipantId = userIdMap[participantId] || participantId;
    console.log('Chat creation request:', { userId, participantId, actualParticipantId });
    
    // Validate user is not trying to chat with themselves
    if (userId === actualParticipantId) {
      throw new BadRequestException('Cannot create chat with yourself');
    }
    
    // Validate actualParticipantId is a valid UUID format (only after mapping)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(actualParticipantId)) {
      throw new BadRequestException(`Invalid participant ID: ${participantId} does not map to a valid user`);  
    }
    
    try {
      return await this.chatService.findOrCreateChat(userId, actualParticipantId);
    } catch (error) {
      if (error.message.includes('User with ID') && error.message.includes('not found')) {
        throw new BadRequestException(`Participant with ID ${participantId} not found`);
      }
      throw error;
    }
  }

  @Get(':chatId/messages')
  async getChatMessages(
    @Request() req,
    @Param('chatId') chatId: string,
    @Query() query: any, // Temporarily remove validation
  ) {
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    return this.chatService.getMessages(chatId, userId, query);
  }

  @Post(':chatId/messages')
  async sendMessage(
    @Request() req,
    @Param('chatId') chatId: string,
    @Body() data: any, // Temporarily remove validation
  ) {
    console.log('Send message request:', { chatId, data, body: req.body });
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    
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
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    await this.chatService.markMessageAsRead(messageId, userId);
    return { success: true };
  }

  @Put(':chatId/read')
  async markChatAsRead(
    @Request() req,
    @Param('chatId') chatId: string,
  ) {
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    await this.chatService.markChatAsRead(chatId, userId);
    return { success: true };
  }

  @Get(':chatId/unread-count')
  async getUnreadCount(
    @Request() req,
    @Param('chatId') chatId: string,
  ) {
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
    const count = await this.chatService.getUnreadMessageCount(chatId, userId);
    return { unreadCount: count };
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Request() req,
    @Param('messageId') messageId: string,
  ) {
    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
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

    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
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

    const userId = req.user?.userId || 'cmfd1s07d0000lwqj11czjf89'; // Use actual demo user ID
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
