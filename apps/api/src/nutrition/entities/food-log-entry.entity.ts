import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { UserProfileEntity } from '../../users/entities/user-profile.entity';
import { FoodItemEntity } from './food-item.entity';
import { MealType } from './meal-type.enum';

@Entity({ name: 'food_log_entry' })
export class FoodLogEntryEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  userId!: string;

  @Column({ type: 'text' })
  foodItemId!: string;

  @Column({ type: 'text' })
  mealType!: MealType;

  @Column({ type: 'real' })
  quantity!: number;

  @Column({ type: 'date' })
  date!: Date;

  @ManyToOne(() => UserProfileEntity, (user) => user.foodLogEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'user_id' })
  user!: UserProfileEntity;

  @ManyToOne(() => FoodItemEntity, (foodItem) => foodItem.foodLogEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'food_item_id' })
  foodItem!: FoodItemEntity;
}
