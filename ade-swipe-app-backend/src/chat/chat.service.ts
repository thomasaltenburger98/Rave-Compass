import { Injectable } from '@nestjs/common';

export interface Message {
  id: string;
  fromUserId: string;
  toUserId: string;
  message: string;
  timestamp: string;
}

@Injectable()
export class ChatService {
  // In-memory store per userId
  private messages: Record<string, Message[]> = {
    '1': [
      {
        id: 'm1',
        fromUserId: '1',
        toUserId: 'me',
        message: 'Lust zu treffen?',
        timestamp: new Date().toISOString(),
      },
    ],
  };

  getMessages(userId: string): Message[] {
    return this.messages[userId] || [];
  }

  sendMessage(userId: string, message: string): Message {
    const msg: Message = {
      id: Date.now().toString(),
      fromUserId: 'me',
      toUserId: userId,
      message,
      timestamp: new Date().toISOString(),
    };
    if (!this.messages[userId]) this.messages[userId] = [];
    this.messages[userId].push(msg);
    return msg;
  }
}
