import { IsDateString, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateNutritionTargetDto {
  @IsNumber()
  @Min(0)
  calories!: number;

  @IsNumber()
  @Min(0)
  protein!: number;

  @IsNumber()
  @Min(0)
  carbs!: number;

  @IsNumber()
  @Min(0)
  fat!: number;

  @IsOptional()
  @IsDateString()
  date?: string;
}
