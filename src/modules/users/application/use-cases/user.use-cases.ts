import { Inject, Injectable } from '@nestjs/common';
import {
  ForbiddenAppError,
  NotFoundAppError,
} from 'src/shared/domain/errors/app-error';
import { AuthenticatedUser } from 'src/shared/domain/types/authenticated-user';
import { UserRole } from 'src/shared/domain/types/enums';
import {
  USER_REPOSITORY,
  UpdateUserInput,
  UserRecord,
  UserRepository,
} from '../../domain/repositories/user.repository';

@Injectable()
export class GetCurrentUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(userId: string): Promise<UserRecord> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    return user;
  }
}

@Injectable()
export class GetUserByIdUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(requester: AuthenticatedUser, targetUserId: string): Promise<UserRecord> {
    if (requester.role !== UserRole.ADMIN && requester.id !== targetUserId) {
      throw new ForbiddenAppError();
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    return user;
  }
}

@Injectable()
export class UpdateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(
    requester: AuthenticatedUser,
    targetUserId: string,
    input: UpdateUserInput,
  ): Promise<UserRecord> {
    const isAdmin = requester.role === UserRole.ADMIN;
    const isSelf = requester.id === targetUserId;

    if (!isAdmin && !isSelf) {
      throw new ForbiddenAppError();
    }

    if (!isAdmin && (input.role || input.isActive !== undefined)) {
      throw new ForbiddenAppError('Solo admin puede actualizar rol o estado');
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    return this.userRepository.updateById(targetUserId, input);
  }
}

@Injectable()
export class DeactivateUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(requester: AuthenticatedUser, targetUserId: string): Promise<void> {
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenAppError();
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw new NotFoundAppError('Usuario no encontrado');
    }

    await this.userRepository.softDeleteById(targetUserId);
  }
}
