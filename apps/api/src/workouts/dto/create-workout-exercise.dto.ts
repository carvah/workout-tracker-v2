import { IsNotEmpty, IsString } from 'class-validator';

export class CreateWorkoutExerciseDto {
  @IsString({ message: 'name must be a string' })
  @IsNotEmpty({ message: 'name should not be empty' })
  name!: string;
}
