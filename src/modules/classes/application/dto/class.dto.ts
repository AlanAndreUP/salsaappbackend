import {
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateClassDto {
  @IsString()
  name!: string;

  @IsString()
  level!: string;

  @IsString()
  professorId!: string;

  @IsString()
  dayOfWeek!: string;

  @IsString()
  startTime!: string;

  @IsString()
  endTime!: string;

  @IsString()
  room!: string;
}

export class UpdateClassDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  professorId?: string;

  @IsOptional()
  @IsString()
  dayOfWeek?: string;

  @IsOptional()
  @IsString()
  startTime?: string;

  @IsOptional()
  @IsString()
  endTime?: string;

  @IsOptional()
  @IsString()
  room?: string;
}

export class EnrollStudentDto {
  @IsString()
  studentId!: string;
}

export class ListClassesQueryDto {
  @IsOptional()
  @IsString()
  level?: string;

  @IsOptional()
  @IsString()
  professorId?: string;
}
