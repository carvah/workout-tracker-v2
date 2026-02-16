import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { ExerciseSetEntity } from './exercise-set.entity';
import { WorkoutSessionEntity } from './workout-session.entity';

@Entity({ name: 'workout_exercise' })
export class WorkoutExerciseEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  name!: string;

  @ManyToOne(() => WorkoutSessionEntity, (session) => session.exercises, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'workout_session_id' })
  workoutSession!: WorkoutSessionEntity;

  @OneToMany(() => ExerciseSetEntity, (exerciseSet) => exerciseSet.workoutExercise, {
    cascade: ['insert', 'update'],
    eager: true
  })
  sets!: ExerciseSetEntity[];
}
