import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { UserProfileEntity } from './user-profile.entity';

@Entity({ name: 'bodyweight_entry' })
export class BodyweightEntryEntity {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @BeforeInsert()
  assignId() {
    this.id = this.id ?? randomUUID();
  }

  @Column({ type: 'text' })
  userId!: string;

  @Column({ type: 'real' })
  weightKg!: number;

  @Column({ type: 'date' })
  date!: Date;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt!: Date;

  @ManyToOne(() => UserProfileEntity, (user) => user.bodyweightEntries, {
    onDelete: 'CASCADE'
  })
  @JoinColumn({ name: 'user_id' })
  user!: UserProfileEntity;
}
