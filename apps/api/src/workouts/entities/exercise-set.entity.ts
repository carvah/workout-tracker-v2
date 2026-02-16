import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { WorkoutExerciseEntity } from './workout-exercise.entity';

@Entity({ name: 'exercise_set' })
export class ExerciseSetEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'real' })
  weight!: number;

  @Column({ type: 'int' })
  reps!: number;

  @ManyToOne(() => WorkoutExerciseEntity, (exercise) => exercise.sets, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'workout_exercise_id' })
  workoutExercise!: WorkoutExerciseEntity;
}
