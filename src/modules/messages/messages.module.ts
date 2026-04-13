import { Module } from '@nestjs/common';
import {
  ListMessagesUseCase,
  SendDirectMessageUseCase,
  SendGlobalNotificationUseCase,
  SendPendingPaymentRemindersUseCase,
} from './application/use-cases/message.use-cases';
import { MessagesController } from './presentation/controllers/messages.controller';

@Module({
  controllers: [MessagesController],
  providers: [
    ListMessagesUseCase,
    SendDirectMessageUseCase,
    SendGlobalNotificationUseCase,
    SendPendingPaymentRemindersUseCase,
  ],
})
export class MessagesModule {}
