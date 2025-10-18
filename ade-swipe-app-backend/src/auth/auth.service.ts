import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import {
  AuthResponse,
  JwtPayload,
  LoginDto,
  SignupDto,
  UpgradeDto,
  OnboardingData,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private async generateTokens(
    userId: string,
    isGuest: boolean,
    email?: string,
  ): Promise<AuthResponse> {
    const payload: JwtPayload = { sub: userId, email, isGuest };
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: '24h',
    });
    const refreshToken = await this.jwtService.signAsync(payload, {
      expiresIn: '10d',
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash },
    });

    return {
      accessToken,
      refreshToken,
      user: { id: userId, email, isGuest },
    };
  }

  async createGuest(onboardingData?: OnboardingData): Promise<AuthResponse> {
    console.log('Creating guest account with onboarding data:', onboardingData);

    // Create the guest user first
    const user = await this.prisma.user.create({
      data: {
        isGuest: true,
      },
    });

    // Process onboarding data if provided
    if (onboardingData) {
      await this.saveOnboardingData(user.id, onboardingData);
    }

    return this.generateTokens(user.id, true);
  }

  async recoverGuest(previousUserId?: string): Promise<AuthResponse> {
    console.log('Recovering guest account. Previous user ID:', previousUserId);

    // Create new guest user
    const user = await this.prisma.user.create({
      data: {
        isGuest: true,
      },
    });

    // Get the first festival (ADE 2025) and set it as default
    const defaultFestival = await this.prisma.festival.findFirst({
      orderBy: { startDate: 'asc' },
    });

    if (defaultFestival) {
      try {
        await this.prisma.userFestivalSelection.create({
          data: {
            userId: user.id,
            festivalId: defaultFestival.id,
          },
        });
        console.log('Default festival set:', defaultFestival.name);
      } catch (error) {
        console.error('Failed to set default festival:', error);
      }
    }

    // Log recovery for analytics
    if (previousUserId) {
      await this.prisma.userAuditLog.create({
        data: {
          userId: user.id,
          action: 'ACCOUNT_RECOVERED',
          ipAddress: null,
          userAgent: `Recovery from user ${previousUserId}`,
        },
      }).catch(err => console.error('Failed to log recovery:', err));
    }

    return this.generateTokens(user.id, true);
  }

  private async saveOnboardingData(
    userId: string,
    data: OnboardingData,
  ): Promise<void> {
    const promises: Promise<any>[] = [];

    // Save festival selection
    if (data.selectedFestivalId) {
      promises.push(
        this.prisma.userFestivalSelection
          .create({
            data: {
              userId,
              festivalId: data.selectedFestivalId,
            },
          })
          .catch((error) => {
            console.error('Failed to save festival selection:', error);
            // Don't throw, just log the error
          }),
      );
    }

    // Save genre and facet preferences
    if (data.selectedGenres?.length || data.selectedVibes?.length) {
      const genreScores: Record<string, number> = {};
      const facetScores: Record<string, number> = {};

      // Convert selected genres to scores (value = 1 for selected)
      if (data.selectedGenres?.length) {
        data.selectedGenres.forEach((genreId) => {
          genreScores[genreId] = 1.0;
        });
      }

      // Convert selected vibes/facets to scores (value = 1 for selected)
      if (data.selectedVibes?.length) {
        data.selectedVibes.forEach((facetId) => {
          facetScores[facetId] = 1.0;
        });
      }

      promises.push(
        this.prisma.userGenreProfile
          .create({
            data: {
              userId,
              genreScores,
              subgenreScores: {}, // Empty for now
              facetScores,
            },
          })
          .catch((error) => {
            console.error('Failed to save genre profile:', error);
            // Don't throw, just log the error
          }),
      );
    }

    // Execute all database operations
    await Promise.allSettled(promises);

    console.log('Onboarding data saved successfully for user:', userId);
  }

  async signup(dto: SignupDto): Promise<AuthResponse> {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, isGuest: false },
    });

    return this.generateTokens(user.id, false, user.email || undefined);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.generateTokens(
      user.id,
      !!user.isGuest,
      user.email || undefined,
    );
  }

  async upgradeAccount(userId: string, dto: UpgradeDto): Promise<void> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing && existing.id !== userId) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { email: dto.email, passwordHash, isGuest: false },
    });
  }

  async refreshTokens(
    userId: string,
    refreshToken: string,
  ): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.refreshTokenHash) {
      throw new ForbiddenException('Access denied');
    }

    const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!valid) {
      throw new ForbiddenException('Access denied');
    }

    return this.generateTokens(
      user.id,
      !!user.isGuest,
      user.email || undefined,
    );
  }

  /* async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (user && await bcrypt.compare(password, user.passwordHash)) {
      const { passwordHash, ...result } = user;
      return result;
    }

    return null;
  } */

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      isGuest: user.isGuest,
      createdAt: user.createdAt,
    };
  }

  async logout(userId: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
  }
}
