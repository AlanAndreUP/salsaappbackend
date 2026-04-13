import { IsOptional, IsString } from 'class-validator';

export class SendDirectMessageDto {
  @IsString()
  recipientUserId!: string;

  @IsString()
  subject!: string;

  @IsString()
  body!: string;
}

export class SendGlobalNotificationDto {
  @IsString()
  subject!: string;

  @IsString()
  body!: string;
}

export class SendPendingPaymentRemindersDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  body?: string;
}
