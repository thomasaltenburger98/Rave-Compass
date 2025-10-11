import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  UseGuards,
  Request,
  UsePipes,
  UnauthorizedException,
} from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import * as userDto from './dto/user.dto';
import * as locationDto from './dto/location.dto';

export interface AuthenticatedRequest {
  user: {
    sub: string; // userId from JWT payload
    email?: string;
    isGuest: boolean;
  };
}

@Controller('user')
//@UseGuards(JwtAuthGuard) // All ETA endpoints require authentication
export class UserController {
  constructor(private userService: UserService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(userDto.CreateUserDtoSchema))
  create(@Body() createUserDto: userDto.CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  // TODO implement later and do E2E tests in real life scenario
  
  /* @Post('location')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(locationDto.LocationDtoSchema))
  setLocation(
    @Request() req: AuthenticatedRequest,
    @Body() location: locationDto.LocationDto,
  ) {
    const userId = req.user.sub;
    console.log('setLocation', userId, location);
    return this.userService.setLocation(userId, location);
  } */

  @Get('genre-profile')
  @UseGuards(JwtAuthGuard)
  async getUserGenreProfile(@Request() req: AuthenticatedRequest) {
    const authenticatedUserId = req.user.sub;
    return this.userService.getUserGenreProfile(authenticatedUserId, false);
  }

  @Get('genre-profile/new')
  @UseGuards(JwtAuthGuard)
  async generateNewUserGenreProfile(@Request() req: AuthenticatedRequest) {
    const authenticatedUserId = req.user.sub;
    return this.userService.getUserGenreProfile(authenticatedUserId, true);
  }

  @Put('genre-profile')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(userDto.UpdateUserGenreProfileDtoSchema))
  async updateUserGenreProfile(
    @Request() req: AuthenticatedRequest,
    @Body() updateDto: userDto.UpdateUserGenreProfileDto,
  ) {
    const userId = req.user.sub;
    // Only allow updating own profile
    return this.userService.updateUserGenreProfile(userId, updateDto);
  }
}
