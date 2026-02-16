import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { WorkoutExerciseEntity } from './workout-exercise.entity';

@Entity({ name: 'workout_session' })
export class WorkoutSessionEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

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
