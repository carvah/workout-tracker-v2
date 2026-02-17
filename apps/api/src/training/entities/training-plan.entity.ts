import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { PlanDayEntity } from './plan-day.entity';

@Entity({ name: 'training_plan' })
export class TrainingPlanEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'boolean', default: false })
  isActive!: boolean;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @OneToMany(() => PlanDayEntity, (day) => day.trainingPlan, {
    cascade: ['insert', 'update', 'remove'],
    eager: true
  })
  days!: PlanDayEntity[];
}
