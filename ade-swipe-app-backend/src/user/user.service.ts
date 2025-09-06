import { Injectable, NotFoundException, Logger, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import * as bcrypt from 'bcrypt';
import { LocationDto } from './dto/location.dto';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
      },
    });

    return user;
  }

  async setLocation(userId: string, location: LocationDto) {
    this.prisma.user.findFirst().then(user => {
      console.log('[setLocation] user', user);
      return this.prisma.user.update({
        where: { id: user?.id },
        data: { latitude: location.latitude, longitude: location.longitude },
      });
    }); 
  }

  async findOne(userId: string) {
    // temporary solution to get user
    return await this.prisma.user.findFirst();
    
    /*return this.prisma.user.findUnique({
      where: { id: userId },
    });*/
  }
}
