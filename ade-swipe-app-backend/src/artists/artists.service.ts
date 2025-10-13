import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateArtistDto, UpdateArtistDto } from './dto/artist.dto';
import { Prisma } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ArtistsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateArtistDto) {
    const { genres, ...artistData } = dto;

    return this.prisma.artist.create({
      data: {
        ...artistData,
        subgenres: genres
          ? {
              create: genres.map((g) => ({
                subgenreId: g.genreId,
                weight: g.weight,
              })),
            }
          : undefined,
      },
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
    });
  }

  async findAll(params?: {
    skip?: number;
    take?: number;
    where?: Prisma.ArtistWhereInput;
    orderBy?: Prisma.ArtistOrderByWithRelationInput;
  }) {
    const { skip, take, where, orderBy } = params || {};

    return this.prisma.artist.findMany({
      skip,
      take,
      where,
      orderBy,
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const artist = await this.prisma.artist.findUnique({
      where: { id },
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
        _count: {
          select: {
            feedbacks: true,
            lineups: true,
          },
        },
      },
    });

    if (!artist) {
      throw new NotFoundException(`Artist with ID ${id} not found`);
    }

    return artist;
  }

  async update(id: string, dto: UpdateArtistDto) {
    const { genres, ...artistData } = dto;

    // Check if artist exists
    await this.findOne(id);

    // If genres are provided, replace them
    if (genres) {
      await this.prisma.artistSubgenre.deleteMany({
        where: { artistId: id },
      });

      await this.prisma.artistSubgenre.createMany({
        data: genres.map((genre) => ({
          artistId: id,
          subgenreId: genre.genreId,
          weight: genre.weight,
        })),
      });
    }

    return this.prisma.artist.update({
      where: { id },
      data: artistData,
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.artist.delete({
      where: { id },
    });
  }

  async findByGenres(genreIds: string[], limit = 20) {
    return this.prisma.artist.findMany({
      where: {
        subgenres: {
          some: {
            subgenreId: { in: genreIds },
          },
        },
      },
      take: limit,
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async updateGenres(
    artistId: string,
    genres: { genreId: string; weight: number }[],
  ) {
    // Delete existing genre associations
    await this.prisma.artistSubgenre.deleteMany({
      where: { artistId },
    });

    // Create new associations
    await this.prisma.artistSubgenre.createMany({
      data: genres.map((g) => ({
        artistId,
        subgenreId: g.genreId,
        weight: g.weight,
      })),
    });

    return this.findOne(artistId);
  }

  async search(query: string, limit = 20) {
    return this.prisma.artist.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: limit,
      include: {
        genre: true,
        subgenres: {
          include: {
            subgenre: true,
          },
        },
        facets: {
          include: {
            facet: true,
          },
        },
      },
    });
  }
}
