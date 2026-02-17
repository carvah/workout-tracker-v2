import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { FoodLogEntryEntity } from './food-log-entry.entity';

@Entity({ name: 'food_item' })
export class FoodItemEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'real' })
  calories!: number;

  @Column({ type: 'real' })
  protein!: number;

  @Column({ type: 'real' })
  carbs!: number;

  @Column({ type: 'real' })
  fat!: number;

  @Column({ type: 'real', default: 100 })
  servingSizeGrams!: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @OneToMany(() => FoodLogEntryEntity, (entry) => entry.foodItem, {
    cascade: ['insert', 'update'],
    eager: false
  })
  foodLogEntries!: FoodLogEntryEntity[];
}
