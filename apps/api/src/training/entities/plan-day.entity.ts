import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { TrainingPlanEntity } from './training-plan.entity';
import { PlanDayExerciseEntity } from './plan-day-exercise.entity';

@Entity({ name: 'plan_day' })
export class PlanDayEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  planId!: string;

  @Column({ type: 'text' })
  dayName!: string;

  @Column({ type: 'int' })
  orderIndex!: number;

  @ManyToOne(() => TrainingPlanEntity, (plan) => plan.days, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'plan_id' })
  trainingPlan!: TrainingPlanEntity;

  @OneToMany(() => PlanDayExerciseEntity, (exercise) => exercise.planDay, {
    cascade: ['insert', 'update', 'remove'],
    eager: true
  })
  exercises!: PlanDayExerciseEntity[];
}
