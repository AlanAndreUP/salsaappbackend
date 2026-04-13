import { Injectable } from '@nestjs/common';
import {
  MessageType,
  PaymentStatus as PrismaPaymentStatus,
  RecipientScope,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import {
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import { PrismaService } from 'src/shared/infrastructure/database/prisma/prisma.service';

const mapMessageType = (type: MessageType): 'message' | 'notification' =>
  type === MessageType.MESSAGE ? 'message' : 'notification';

const mapRecipientScope = (scope: RecipientScope): 'user' | 'all' =>
  scope === RecipientScope.USER ? 'user' : 'all';

@Injectable()
export class ListMessagesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(currentUser: AuthenticatedUser) {
    const messages = await this.prisma.message.findMany({
      where: {
        OR: [
          { recipientScope: RecipientScope.ALL },
          { recipientUserId: currentUser.id },
        ],
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: { sentAt: 'desc' },
    });

    return messages.map((message) => ({
      ...message,
      type: mapMessageType(message.type),
      recipientScope: mapRecipientScope(message.recipientScope),
    }));
  }
}

@Injectable()
export class SendDirectMessageUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    input: {
      recipientUserId: string;
      subject: string;
      body: string;
    },
  ) {
    if (![UserRole.ADMIN, UserRole.PROFESSOR].includes(currentUser.role)) {
      throw new ForbiddenAppError();
    }

    const recipient = await this.prisma.user.findUnique({
      where: { id: input.recipientUserId },
      select: {
        id: true,
        name: true,
      },
    });

    if (!recipient) {
      throw new NotFoundAppError('Destinatario no encontrado');
    }

    const message = await this.prisma.message.create({
      data: {
        type: MessageType.MESSAGE,
        subject: input.subject,
        body: input.body,
        recipientScope: RecipientScope.USER,
        recipientUserId: input.recipientUserId,
        createdBy: currentUser.id,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    return {
      ...message,
      type: mapMessageType(message.type),
      recipientScope: mapRecipientScope(message.recipientScope),
    };
  }
}

@Injectable()
export class SendGlobalNotificationUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    input: {
      subject: string;
      body: string;
    },
  ) {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const message = await this.prisma.message.create({
      data: {
        type: MessageType.NOTIFICATION,
        subject: input.subject,
        body: input.body,
        recipientScope: RecipientScope.ALL,
        createdBy: currentUser.id,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    return {
      ...message,
      type: mapMessageType(message.type),
      recipientScope: mapRecipientScope(message.recipientScope),
    };
  }
}

@Injectable()
export class SendPendingPaymentRemindersUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    currentUser: AuthenticatedUser,
    input: {
      subject?: string;
      body?: string;
    },
  ) {
    if (currentUser.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const students = await this.prisma.user.findMany({
      where: {
        role: PrismaUserRole.Estudiante,
        paymentStatus: PrismaPaymentStatus.PENDIENTE,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (students.length === 0) {
      return { sentCount: 0, recipients: [] };
    }

    const subject = input.subject ?? 'Recordatorio de pago pendiente';
    const baseBody =
      input.body ??
      'Tienes un pago pendiente. Por favor revisa tu estado y contacta al staff si ya realizaste el pago.';

    await this.prisma.message.createMany({
      data: students.map((student) => ({
        type: MessageType.NOTIFICATION,
        subject,
        body: `${baseBody} Alumno: ${student.name}.`,
        recipientScope: RecipientScope.USER,
        recipientUserId: student.id,
        createdBy: currentUser.id,
      })),
    });

    return {
      sentCount: students.length,
      recipients: students,
    };
  }
}
