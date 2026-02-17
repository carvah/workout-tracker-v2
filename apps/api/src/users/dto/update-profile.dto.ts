import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min, IsIn } from 'class-validator';

export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';

const genderValues: Gender[] = ['male', 'female', 'other'];
const activityLevelValues: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];

export class UpdateProfileDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'heightCm must be an integer' })
  @Min(1, { message: 'heightCm must be at least 1' })
  heightCm?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'age must be an integer' })
  @Min(1, { message: 'age must be at least 1' })
  age?: number | null;

  @IsOptional()
  @IsString({ message: 'gender must be a string' })
  @IsIn(genderValues, { message: 'gender must be one of: male, female, other' })
  gender?: Gender | null;

  @IsOptional()
  @IsString({ message: 'activityLevel must be a string' })
  @IsIn(activityLevelValues, { message: 'activityLevel must be one of: sedentary, light, moderate, active, very_active' })
  activityLevel?: ActivityLevel | null;
}
