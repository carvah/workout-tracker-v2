import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { UserProfileEntity } from '../../users/entities/user-profile.entity';

@Entity({ name: 'nutrition_target' })
export class NutritionTargetEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  userId!: string;

  @Column({ type: 'real' })
  calories!: number;

  @Column({ type: 'real' })
  protein!: number;

  @Column({ type: 'real' })
  carbs!: number;

  @Column({ type: 'real' })
  fat!: number;

  @Column({ type: 'date' })
  date!: Date;

  @ManyToOne(() => UserProfileEntity, (user) => user.nutritionTargets, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'user_id' })
  user!: UserProfileEntity;
}
