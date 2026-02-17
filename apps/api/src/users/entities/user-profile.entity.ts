import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { BodyweightEntryEntity } from './bodyweight-entry.entity';
import { NutritionTargetEntity } from '../../nutrition/entities/nutrition-target.entity';
import { FoodLogEntryEntity } from '../../nutrition/entities/food-log-entry.entity';
import { FoodItemEntity } from '../../nutrition/entities/food-item.entity';

export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

@Entity({ name: 'user_profile' })
export class UserProfileEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'int', nullable: true })
  heightCm!: number | null;

  @Column({ type: 'int', nullable: true })
  age!: number | null;

  @Column({ type: 'text', nullable: true })
  gender!: Gender | null;

  @Column({ type: 'text', nullable: true })
  activityLevel!: ActivityLevel | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt!: Date;

  @OneToMany(() => BodyweightEntryEntity, (entry) => entry.user, {
    cascade: ['insert', 'update'],
    eager: false
  })
  bodyweightEntries!: BodyweightEntryEntity[];

  @OneToMany(() => NutritionTargetEntity, (target) => target.user, {
    cascade: ['insert', 'update'],
    eager: false
  })
  nutritionTargets!: NutritionTargetEntity[];

  @OneToMany(() => FoodLogEntryEntity, (entry) => entry.user, {
    cascade: ['insert', 'update'],
    eager: false
  })
  foodLogEntries!: FoodLogEntryEntity[];
}
