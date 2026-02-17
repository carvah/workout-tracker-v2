import { Type } from 'class-transformer';
import { IsDateString, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateBodyweightDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'weightKg must be a number' })
  @Min(0.1, { message: 'weightKg must be at least 0.1' })
  weightKg!: number;

  @IsDateString({}, { message: 'date must be a valid ISO 8601 date string' })
  date!: string;

  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  @MaxLength(500, { message: 'notes must be at most 500 characters' })
  notes?: string;
}
