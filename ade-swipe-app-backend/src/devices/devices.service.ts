import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateDeviceTokenDto } from './dto/device-token.dto';

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateDeviceTokenDto) {
    const { userId, token, os } = dto;
    return this.prisma.deviceToken.upsert({
      where: { token },
      update: { userId, os },
      create: { userId, token, os },
    });
  }

  remove(id: string) {
    return this.prisma.deviceToken.delete({ where: { id } });
  }
}
