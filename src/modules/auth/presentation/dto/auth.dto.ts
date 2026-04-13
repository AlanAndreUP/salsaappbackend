import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterStudentDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  phone?: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  password!: string;
}

export class RefreshSessionDto {
  @IsString()
  refreshToken!: string;
}
