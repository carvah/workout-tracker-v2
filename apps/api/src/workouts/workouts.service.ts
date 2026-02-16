import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWorkoutExerciseDto } from './dto/create-workout-exercise.dto';
import { CreateWorkoutSessionDto } from './dto/create-workout-session.dto';
import { WorkoutExerciseEntity } from './entities/workout-exercise.entity';
import { WorkoutSessionEntity } from './entities/workout-session.entity';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(WorkoutSessionEntity)
    private readonly workoutSessionRepository: Repository<WorkoutSessionEntity>,
    @InjectRepository(WorkoutExerciseEntity)
    private readonly workoutExerciseRepository: Repository<WorkoutExerciseEntity>
  ) {}

  async createSession(dto: CreateWorkoutSessionDto): Promise<WorkoutSessionEntity> {
    const session = this.workoutSessionRepository.create({
      date: new Date(dto.date),
      duration: dto.duration,
      notes: dto.notes?.trim() ? dto.notes.trim() : null
    });

    return this.workoutSessionRepository.save(session);
  }

  async listSessions(): Promise<WorkoutSessionEntity[]> {
    return this.workoutSessionRepository.find({ order: { date: 'DESC' } });
  }

  async addExerciseToSession(sessionId: string, dto: CreateWorkoutExerciseDto) {
    const session = await this.workoutSessionRepository.findOne({ where: { id: sessionId } });

    if (!session) {
      throw new NotFoundException(`Workout session ${sessionId} not found`);
    }

    const exercise = this.workoutExerciseRepository.create({
      name: dto.name.trim(),
      workoutSession: session
    });

    const savedExercise = await this.workoutExerciseRepository.save(exercise);

    return {
      id: savedExercise.id,
      name: savedExercise.name,
      workoutSessionId: session.id
    };
  }
}
