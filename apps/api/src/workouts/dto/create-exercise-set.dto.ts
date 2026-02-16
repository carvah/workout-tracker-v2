import { Type } from 'class-transformer';
import { IsNumber, IsPositive, IsInt, Min } from 'class-validator';

export class CreateExerciseSetDto {
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false }, { message: 'weight must be a number' })
  @IsPositive({ message: 'weight must be greater than 0' })
  weight!: number;

  @Type(() => Number)
  @IsInt({ message: 'reps must be an integer number' })
  @Min(1, { message: 'reps must be at least 1' })
  reps!: number;
}
