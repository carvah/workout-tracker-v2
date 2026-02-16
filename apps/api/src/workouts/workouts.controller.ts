import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateExerciseSetDto } from './dto/create-exercise-set.dto';
import { CreateWorkoutExerciseDto } from './dto/create-workout-exercise.dto';
import { CreateWorkoutSessionDto } from './dto/create-workout-session.dto';
import { WorkoutsService } from './workouts.service';

@Controller('workouts/sessions')
export class WorkoutsController {
  constructor(@Inject(WorkoutsService) private readonly workoutsService: WorkoutsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  createSession(@Body() payload: unknown) {
    const dto = plainToInstance(CreateWorkoutSessionDto, payload);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }

    return this.workoutsService.createSession(dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  listSessions() {
    return this.workoutsService.listSessions();
  }

  @Post(':sessionId/exercises')
  @HttpCode(HttpStatus.CREATED)
  addExercise(@Param('sessionId') sessionId: string, @Body() payload: unknown) {
    const dto = plainToInstance(CreateWorkoutExerciseDto, payload);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }

    return this.workoutsService.addExerciseToSession(sessionId, dto);
  }

  @Post('exercises/:exerciseId/sets')
  @HttpCode(HttpStatus.CREATED)
  addSet(@Param('exerciseId') exerciseId: string, @Body() payload: unknown) {
    const dto = plainToInstance(CreateExerciseSetDto, payload);
    const errors = validateSync(dto, { whitelist: true, forbidNonWhitelisted: true });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }

    return this.workoutsService.addSetToExercise(exerciseId, dto);
  }
}
