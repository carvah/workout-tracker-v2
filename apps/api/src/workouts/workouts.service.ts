import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateWorkoutSessionDto } from './dto/create-workout-session.dto';
import { WorkoutSessionEntity } from './entities/workout-session.entity';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(WorkoutSessionEntity)
    private readonly workoutSessionRepository: Repository<WorkoutSessionEntity>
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
}
