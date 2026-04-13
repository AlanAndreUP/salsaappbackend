export class AppError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export class BadRequestAppError extends AppError {
  constructor(message: string, details?: unknown) {
    super('BAD_REQUEST', 400, message, details);
  }
}

export class UnauthorizedAppError extends AppError {
  constructor(message = 'No autorizado') {
    super('UNAUTHORIZED', 401, message);
  }
}

export class ForbiddenAppError extends AppError {
  constructor(message = 'No tienes permisos para realizar esta accion') {
    super('FORBIDDEN', 403, message);
  }
}

export class NotFoundAppError extends AppError {
  constructor(message = 'Recurso no encontrado') {
    super('NOT_FOUND', 404, message);
  }
}

export class ConflictAppError extends AppError {
  constructor(message: string) {
    super('CONFLICT', 409, message);
  }
}
