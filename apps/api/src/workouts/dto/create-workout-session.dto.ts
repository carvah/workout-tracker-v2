import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateWorkoutSessionDto {
  @IsDateString({}, { message: 'date must be a valid ISO 8601 date string' })
  date!: string;

  @Type(() => Number)
  @IsInt({ message: 'duration must be an integer number of minutes' })
  @Min(1, { message: 'duration must be at least 1 minute' })
  duration!: number;

  @IsOptional()
  @IsString({ message: 'notes must be a string' })
  @MaxLength(2000, { message: 'notes must be at most 2000 characters' })
  notes?: string;
}
