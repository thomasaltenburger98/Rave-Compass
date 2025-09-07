import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Facet } from '@prisma/client';

@Injectable()
export class VibesService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<Facet[]> {
    return this.prisma.facet.findMany({
      orderBy: [{ label: 'asc' }],
    });
  }
}
