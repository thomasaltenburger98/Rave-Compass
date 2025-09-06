import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Genre } from '@prisma/client';

@Injectable()
export class GenresService {
  constructor(private prisma: PrismaService) {}

  async findAll(): Promise<Genre[]> {
    return this.prisma.genre.findMany({
      orderBy: [
        { label: 'asc' },
      ],
    });
  }

  async findById(id: string): Promise<Genre | null> {
    return this.prisma.genre.findUnique({
      where: { id },
      include: {
        subgenres: true,
      },
    });
  }

  async getGenreHierarchy(): Promise<any[]> {
    const genres = await this.prisma.genre.findMany({
      include: {
        subgenres: true,
      },
    });

    // Return genres with their subgenres (flat structure)
    return genres.map(genre => ({
      ...genre,
      children: genre.subgenres,
    }));
  }

  async validateGenreIds(genreIds: string[]): Promise<boolean> {
    const existingGenres = await this.prisma.genre.findMany({
      where: {
        id: { in: genreIds },
      },
      select: { id: true },
    });

    return existingGenres.length === genreIds.length;
  }

  async getGenresByIds(genreIds: string[]): Promise<Genre[]> {
    return this.prisma.genre.findMany({
      where: {
        id: { in: genreIds },
      },
    });
  }
}
