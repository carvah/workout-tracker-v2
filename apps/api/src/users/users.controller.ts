import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateBodyweightDto } from './dto/create-bodyweight.dto';
import { CreateProfileDto } from './dto/create-profile.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(@Inject(UsersService) private readonly usersService: UsersService) {}

  @Post('profile')
  @HttpCode(HttpStatus.CREATED)
  async createOrUpdateProfile(@Body() payload: unknown) {
    // Support both create (partial) and update (full) operations
    const dto = plainToInstance(CreateProfileDto, payload);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }

    return this.usersService.createOrUpdateProfile(dto);
  }

  @Get('profile')
  @HttpCode(HttpStatus.OK)
  async getProfile() {
    const profile = await this.usersService.getProfile();
    
    // Return explicit 204 No Content when no profile exists
    if (!profile) {
      return {};
    }
    
    return profile;
  }

  @Post('bodyweight')
  @HttpCode(HttpStatus.CREATED)
  async addBodyweightEntry(@Body() payload: unknown) {
    const dto = plainToInstance(CreateBodyweightDto, payload);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }

    return this.usersService.addBodyweightEntry(dto);
  }

  @Get('bodyweight')
  @HttpCode(HttpStatus.OK)
  async getBodyweightHistory(@Query('limit') limit: string = '7') {
    const limitNum = parseInt(limit, 10);
    const validLimit = isNaN(limitNum) || limitNum < 1 ? 7 : Math.min(limitNum, 100);
    
    return this.usersService.getBodyweightHistory(validLimit);
  }
}
