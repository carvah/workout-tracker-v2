import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { WorkoutExerciseEntity } from './workout-exercise.entity';

@Entity({ name: 'workout_session' })
export class WorkoutSessionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'datetime' })
  date!: Date;

  @Column({ type: 'int' })
  duration!: number;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @OneToMany(() => WorkoutExerciseEntity, (exercise) => exercise.workoutSession, {
    cascade: ['insert', 'update'],
    eager: true
  })
  exercises!: WorkoutExerciseEntity[];
}
