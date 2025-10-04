import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateDeviceTokenDto } from './dto/device-token.dto';

@Injectable()
export class DevicesService {
  constructor(private prisma: PrismaService) {}

  create(userId, dto: CreateDeviceTokenDto) {
    const { token, os } = dto;
    return this.prisma.deviceToken.upsert({
      where: { token },
      update: { userId, os },
      create: { userId, token, os },
    });
  }

  remove(id: string) {
    return this.prisma.deviceToken.delete({ where: { id } });
  }

  findByUserId(userId: string) {
    return this.prisma.deviceToken.findMany({ where: { userId } });
  }
}
