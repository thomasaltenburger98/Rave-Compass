import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type {
  LoginDto,
  SignupDto,
  UpgradeDto,
  CreateGuestDto,
  RecoverGuestDto,
} from './dto/auth.dto';
import {
  LoginDtoSchema,
  SignupDtoSchema,
  UpgradeDtoSchema,
  CreateGuestDtoSchema,
  RecoverGuestDtoSchema,
} from './dto/auth.dto';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('guest')
  @UsePipes(new ZodValidationPipe(CreateGuestDtoSchema))
  async guest(@Body() dto: CreateGuestDto) {
    return this.authService.createGuest(dto.onboardingData);
  }

  @Post('guest-recover')
  @UsePipes(new ZodValidationPipe(RecoverGuestDtoSchema))
  async guestRecover(@Body() dto: RecoverGuestDto) {
    return this.authService.recoverGuest(dto.previousUserId);
  }

  @Post('signup')
  @UsePipes(new ZodValidationPipe(SignupDtoSchema))
  async signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(LoginDtoSchema))
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('upgrade')
  @UsePipes(new ZodValidationPipe(UpgradeDtoSchema))
  async upgrade(@Req() req, @Body() dto: UpgradeDto) {
    await this.authService.upgradeAccount(req.user.sub, dto);
    return { success: true };
  }

  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  async refresh(@Req() req) {
    const token = req.headers.authorization?.replace('Bearer ', '');
    return this.authService.refreshTokens(req.user.sub, token);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@Req() req) {
    return this.authService.getMe(req.user.sub);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@Req() req) {
    await this.authService.logout(req.user.sub);
    return { success: true };
  }
}
