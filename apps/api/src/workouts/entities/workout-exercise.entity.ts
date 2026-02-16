import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { ExerciseSetEntity } from './exercise-set.entity';
import { WorkoutSessionEntity } from './workout-session.entity';

@Entity({ name: 'workout_exercise' })
export class WorkoutExerciseEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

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
