import { IsNumber, IsString, Min, MinLength } from 'class-validator';

export class CreatePlanDayDto {
  @IsString()
  @MinLength(1)
  dayName!: string;

  @IsNumber()
  @Min(0)
  orderIndex!: number;
}
