import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class FacetsService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.facet.findMany({
      orderBy: { label: 'asc' },
    });
  }

  async findById(id: string) {
    return this.prisma.facet.findUnique({
      where: { id },
    });
  }
}
