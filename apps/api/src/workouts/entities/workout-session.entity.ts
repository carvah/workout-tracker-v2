import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { WorkoutExerciseEntity } from './workout-exercise.entity';
import { PlanDayEntity } from '../../training/entities/plan-day.entity';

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

  @Column({ type: 'text', nullable: true })
  planDayId!: string | null;

  @ManyToOne(() => PlanDayEntity, (planDay) => planDay.id, {
    onDelete: 'SET NULL',
    nullable: true
  })
  @JoinColumn({ name: 'plan_day_id' })
  planDay!: PlanDayEntity | null;

  @OneToMany(() => WorkoutExerciseEntity, (exercise) => exercise.workoutSession, {
    cascade: ['insert', 'update'],
    eager: true
  })
  exercises!: WorkoutExerciseEntity[];
}
