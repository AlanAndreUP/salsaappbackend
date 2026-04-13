import {
  IsDateString,
  IsNumber,
  IsPositive,
  IsString,
} from 'class-validator';

export class RegisterPaymentDto {
  @IsString()
  studentId!: string;

  @IsNumber()
  @IsPositive()
  amount!: number;

  @IsDateString()
  paymentDate!: string;

  @IsDateString()
  dueDate!: string;
}
