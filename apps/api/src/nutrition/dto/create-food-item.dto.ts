import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class CreateFoodItemDto {
  @IsString()
  @MinLength(1)
  name!: string;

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

  @IsNumber()
  @Min(1)
  servingSizeGrams!: number;
}
