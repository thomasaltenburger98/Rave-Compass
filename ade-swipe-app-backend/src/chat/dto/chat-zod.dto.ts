import { z } from 'zod';
import { MessageType, MessageStatus } from '@prisma/client';

export const SendMessageDtoSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  messageType: z.nativeEnum(MessageType).optional().default(MessageType.TEXT),
  attachmentUrl: z.string().optional(),
});

export const GetMessagesDtoSchema = z.object({
  page: z.coerce.number().min(1).optional().default(1),
  limit: z.coerce.number().min(1).max(100).optional().default(50),
  cursor: z.string().optional(),
});

export const MarkMessageReadDtoSchema = z.object({
  messageId: z.string().min(1, 'Message ID is required'),
});

export const TypingIndicatorDtoSchema = z.object({
  chatId: z.string().min(1, 'Chat ID is required'),
  userId: z.string().min(1, 'User ID is required'),
});

export type SendMessageDto = z.infer<typeof SendMessageDtoSchema>;
export type GetMessagesDto = z.infer<typeof GetMessagesDtoSchema>;
export type MarkMessageReadDto = z.infer<typeof MarkMessageReadDtoSchema>;
export type TypingIndicatorDto = z.infer<typeof TypingIndicatorDtoSchema>;