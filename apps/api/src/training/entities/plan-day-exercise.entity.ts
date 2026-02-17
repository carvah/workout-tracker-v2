import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { PlanDayEntity } from './plan-day.entity';

@Entity({ name: 'plan_day_exercise' })
export class PlanDayExerciseEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  planDayId!: string;

  @Column({ type: 'text' })
  exerciseName!: string;

  @Column({ type: 'int' })
  sets!: number;

  @Column({ type: 'text' })
  reps!: string;

  @Column({ type: 'int' })
  orderIndex!: number;

  @ManyToOne(() => PlanDayEntity, (day) => day.exercises, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'plan_day_id' })
  planDay!: PlanDayEntity;
}
