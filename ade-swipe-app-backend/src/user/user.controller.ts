import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  UsePipes,
} from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import * as userDto from './dto/user.dto';
import * as locationDto from './dto/location.dto';

interface AuthenticatedRequest {
  user: {
    userId: string;
    email: string;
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

  @Post(':userId/location')
  //@UsePipes(new ZodValidationPipe(locationDto.LocationDtoSchema))
  setLocation(
    @Param('userId') userId: string,
    @Body() location: locationDto.LocationDto,
  ) {
    console.log('setLocation', userId, location);
    return this.userService.setLocation(userId, location);
  }
}
