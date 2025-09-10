import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import { MessageType as PrismaMessageType, MessageStatus as PrismaMessageStatus } from '@prisma/client';

export { MessageType, MessageStatus } from '@prisma/client';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  content: string;

  @IsOptional()
  messageType?: PrismaMessageType = PrismaMessageType.TEXT;

  @IsString()
  @IsOptional()
  attachmentUrl?: string;
}

export class GetMessagesDto {
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 50;

  @IsString()
  @IsOptional()
  cursor?: string;
}

export class MarkMessageReadDto {
  @IsString()
  @IsNotEmpty()
  messageId: string;
}

export class ChatResponseDto {
  id: string;
  participant1Id: string;
  participant2Id: string;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  participant1?: {
    id: string;
    email: string | null;
  };
  participant2?: {
    id: string;
    email: string | null;
  };
  lastMessage?: MessageResponseDto;
  unreadCount?: number;
}

export class MessageResponseDto {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  messageType: PrismaMessageType;
  attachmentUrl: string | null;
  status: PrismaMessageStatus;
  createdAt: Date;
  updatedAt: Date;
  readAt: Date | null;
  sender?: {
    id: string;
    email: string | null;
  };
}

export class PaginatedMessagesResponseDto {
  messages: MessageResponseDto[];
  hasMore: boolean;
  nextCursor: string | null;
  totalCount: number;
}

export class TypingIndicatorDto {
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;
}