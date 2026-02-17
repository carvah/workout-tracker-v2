import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class CreatePlanDayExerciseDto {
  @IsString()
  @MinLength(1)
  exerciseName!: string;

  @IsNumber()
  @Min(1)
  sets!: number;

  @IsString()
  @MinLength(1)
  reps!: string;

  @IsNumber()
  @Min(0)
  orderIndex!: number;
}
