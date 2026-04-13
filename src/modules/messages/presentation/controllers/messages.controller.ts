import {
  Body,
  Controller,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { CurrentUser } from 'src/shared/infrastructure/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/shared/infrastructure/guards/jwt-auth.guard';
import { RolesGuard } from 'src/shared/infrastructure/guards/roles.guard';
import {
  ListMessagesUseCase,
  SendDirectMessageUseCase,
  SendGlobalNotificationUseCase,
  SendPendingPaymentRemindersUseCase,
} from '../../application/use-cases/message.use-cases';
import {
  SendDirectMessageDto,
  SendGlobalNotificationDto,
  SendPendingPaymentRemindersDto,
} from '../../application/dto/message.dto';

@ApiTags('Messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('messages')
export class MessagesController {
  constructor(
    private readonly listMessagesUseCase: ListMessagesUseCase,
    private readonly sendDirectMessageUseCase: SendDirectMessageUseCase,
    private readonly sendGlobalNotificationUseCase: SendGlobalNotificationUseCase,
    private readonly sendPendingPaymentRemindersUseCase: SendPendingPaymentRemindersUseCase,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.listMessagesUseCase.execute(user);
  }

  @Post('direct')
  sendDirect(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendDirectMessageDto,
  ) {
    return this.sendDirectMessageUseCase.execute(user, dto);
  }

  @Post('global')
  sendGlobal(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendGlobalNotificationDto,
  ) {
    return this.sendGlobalNotificationUseCase.execute(user, dto);
  }

  @Post('reminders/pending-payments')
  sendPendingReminders(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SendPendingPaymentRemindersDto,
  ) {
    return this.sendPendingPaymentRemindersUseCase.execute(user, dto);
  }
}
