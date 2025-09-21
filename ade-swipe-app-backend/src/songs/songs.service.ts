import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSongDto, UpdateSongDto } from './dto/song.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class SongsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSongDto) {
    const { artists, ...songData } = dto;

    return this.prisma.song.create({
      data: {
        ...songData,
        artists: {
          create: artists.map((a) => ({
            artistId: a.artistId,
          })),
        },
      },
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });
  }

  async findAll(params?: {
    skip?: number;
    take?: number;
    where?: Prisma.SongWhereInput;
    orderBy?: Prisma.SongOrderByWithRelationInput;
  }) {
    const { skip, take, where, orderBy } = params || {};

    return this.prisma.song.findMany({
      skip,
      take,
      where,
      orderBy,
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const song = await this.prisma.song.findUnique({
      where: { id },
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });

    if (!song) {
      throw new NotFoundException(`Song with ID ${id} not found`);
    }

    return song;
  }

  async update(id: string, dto: UpdateSongDto) {
    const { artists, ...songData } = dto;

    // Check if artist exists
    await this.findOne(id);

    // If genres are provided, replace them
    if (artists) {
      await this.prisma.songArtist.deleteMany({
        where: { songId: id },
      });

      await this.prisma.songArtist.createMany({
        data: artists.map((artist) => ({
          songId: id,
          artistId: artist.artistId,
        })),
      });
    }

    return this.prisma.song.update({
      where: { id },
      data: songData,
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.song.delete({
      where: { id },
    });
  }

  async findByArtists(artistIds: string[], limit = 20) {
    return this.prisma.song.findMany({
      where: {
        artists: {
          some: {
            artistId: { in: artistIds },
          },
        },
      },
      take: limit,
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async updateArtists(songId: string, artists: { artistId: string }[]) {
    // Delete existing artist associations
    await this.prisma.songArtist.deleteMany({
      where: { songId },
    });

    // Create new associations
    await this.prisma.songArtist.createMany({
      data: artists.map((a) => ({
        songId,
        artistId: a.artistId,
      })),
    });

    return this.findOne(songId);
  }

  async search(query: string, limit = 20) {
    return this.prisma.song.findMany({
      where: {
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      take: limit,
      include: {
        artists: {
          include: {
            artist: true,
          },
        },
      },
    });
  }
}
