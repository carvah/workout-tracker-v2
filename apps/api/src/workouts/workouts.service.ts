import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateExerciseSetDto } from './dto/create-exercise-set.dto';
import { CreateWorkoutExerciseDto } from './dto/create-workout-exercise.dto';
import { CreateWorkoutSessionDto } from './dto/create-workout-session.dto';
import { ExerciseSetEntity } from './entities/exercise-set.entity';
import { WorkoutExerciseEntity } from './entities/workout-exercise.entity';
import { WorkoutSessionEntity } from './entities/workout-session.entity';

export interface WorkoutSessionHistoryItem {
  id: string;
  date: string;
  duration: number;
  notes: string | null;
  exercises: Array<{
    id: string;
    name: string;
    sets: Array<{
      id: string;
      weight: number;
      reps: number;
    }>;
  }>;
}

export interface ExercisePerformanceItem {
  setId: string;
  sessionId: string;
  sessionDate: string;
  exerciseId: string;
  weight: number;
  reps: number;
}

export interface ExerciseDetailResponse {
  exerciseName: string;
  performances: ExercisePerformanceItem[];
}

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(WorkoutSessionEntity)
    private readonly workoutSessionRepository: Repository<WorkoutSessionEntity>,
    @InjectRepository(WorkoutExerciseEntity)
    private readonly workoutExerciseRepository: Repository<WorkoutExerciseEntity>,
    @InjectRepository(ExerciseSetEntity)
    private readonly exerciseSetRepository: Repository<ExerciseSetEntity>
  ) {}

  async createSession(dto: CreateWorkoutSessionDto): Promise<WorkoutSessionEntity> {
    const session = this.workoutSessionRepository.create({
      date: new Date(dto.date),
      duration: dto.duration,
      notes: dto.notes?.trim() ? dto.notes.trim() : null
    });

    return this.workoutSessionRepository.save(session);
  }

  async listSessions(): Promise<WorkoutSessionHistoryItem[]> {
    const sessions = await this.workoutSessionRepository.find({
      order: { date: 'DESC', id: 'DESC' }
    });

    return sessions.map((session) => ({
      id: session.id,
      date: session.date.toISOString(),
      duration: session.duration,
      notes: session.notes,
      exercises: (session.exercises ?? []).map((exercise) => ({
        id: exercise.id,
        name: exercise.name,
        sets: (exercise.sets ?? []).map((set) => ({
          id: set.id,
          weight: set.weight,
          reps: set.reps
        }))
      }))
    }));
  }

  async getExerciseDetail(exerciseName: string): Promise<ExerciseDetailResponse> {
    const normalizedName = exerciseName.trim();

    const matchingExercises = await this.workoutExerciseRepository
      .createQueryBuilder('exercise')
      .where('LOWER(exercise.name) = LOWER(:exerciseName)', { exerciseName: normalizedName })
      .getMany();

    if (matchingExercises.length === 0) {
      throw new NotFoundException(`Workout exercise ${normalizedName} not found`);
    }

    const performancesRaw = await this.exerciseSetRepository
      .createQueryBuilder('set')
      .innerJoin('set.workoutExercise', 'exercise')
      .innerJoin('exercise.workoutSession', 'session')
      .where('LOWER(exercise.name) = LOWER(:exerciseName)', { exerciseName: normalizedName })
      .orderBy('session.date', 'DESC')
      .addOrderBy('session.id', 'DESC')
      .addOrderBy('exercise.id', 'DESC')
      .addOrderBy('set.id', 'DESC')
      .select([
        'set.id AS setId',
        'set.weight AS weight',
        'set.reps AS reps',
        'exercise.id AS exerciseId',
        'session.id AS sessionId',
        'session.date AS sessionDate'
      ])
      .limit(5)
      .getRawMany<{
        setId: string;
        weight: number;
        reps: number;
        exerciseId: string;
        sessionId: string;
        sessionDate: string;
      }>();

    return {
      exerciseName: normalizedName,
      performances: performancesRaw.map((performance) => ({
        setId: performance.setId,
        sessionId: performance.sessionId,
        sessionDate: new Date(performance.sessionDate).toISOString(),
        exerciseId: performance.exerciseId,
        weight: Number(performance.weight),
        reps: Number(performance.reps)
      }))
    };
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

  async addSetToExercise(exerciseId: string, dto: CreateExerciseSetDto) {
    const exercise = await this.workoutExerciseRepository.findOne({ where: { id: exerciseId } });

    if (!exercise) {
      throw new NotFoundException(`Workout exercise ${exerciseId} not found`);
    }

    const exerciseSet = this.exerciseSetRepository.create({
      weight: dto.weight,
      reps: dto.reps,
      workoutExercise: exercise
    });

    const savedSet = await this.exerciseSetRepository.save(exerciseSet);

    return {
      id: savedSet.id,
      weight: savedSet.weight,
      reps: savedSet.reps,
      workoutExerciseId: exercise.id
    };
  }
}
