import { Controller, Get, Param, Post, Body } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly service: ChatService) {}

  @Get(':id')
  getMessages(@Param('id') id: string) {
    return this.service.getMessages(id);
  }

  @Post(':id')
  sendMessage(@Param('id') id: string, @Body('message') message: string) {
    return this.service.sendMessage(id, message);
  }
}
