import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { WorkoutExerciseEntity } from './workout-exercise.entity';

@Entity({ name: 'exercise_set' })
export class ExerciseSetEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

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
