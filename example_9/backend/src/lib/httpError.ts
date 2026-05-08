export type ErrorCode =
  | 'invalid_input'
  | 'not_found'
  | 'provider_unavailable'
  | 'internal_error';

export type ErrorPayload = {
  error: ErrorCode;
  message: string;
  details?: unknown;
};

export class BadRequestError extends Error {
  readonly code: ErrorCode = 'invalid_input';
  readonly status = 400;
  readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'BadRequestError';
    this.details = details;
  }
}

export class ValidationError extends Error {
  readonly code: ErrorCode = 'invalid_input';
  readonly status = 422;
  readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

export class NotFoundError extends Error {
  readonly code: ErrorCode = 'not_found';
  readonly status = 404;

  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export type ProviderErrorReason = 'timeout' | 'http_error' | 'invalid_body' | 'transport_error';

export class ProviderError extends Error {
  readonly code: ErrorCode = 'provider_unavailable';
  readonly status = 502;
  readonly reason: ProviderErrorReason;
  readonly providerStatus?: number;

  constructor(reason: ProviderErrorReason, message: string, providerStatus?: number, cause?: unknown) {
    super(message);
    this.name = 'ProviderError';
    this.reason = reason;
    this.providerStatus = providerStatus;
    if (cause !== undefined) {
      (this as { cause?: unknown }).cause = cause;
    }
  }
}

export function toErrorPayload(error: unknown): { status: number; body: ErrorPayload } {
  if (error instanceof BadRequestError) {
    return {
      status: error.status,
      body: { error: error.code, message: error.message, details: error.details },
    };
  }
  if (error instanceof ValidationError) {
    return {
      status: error.status,
      body: { error: error.code, message: error.message, details: error.details },
    };
  }
  if (error instanceof NotFoundError) {
    return {
      status: error.status,
      body: { error: error.code, message: error.message },
    };
  }
  if (error instanceof ProviderError) {
    return {
      status: error.status,
      body: {
        error: error.code,
        message: 'Não foi possível obter os dados meteorológicos no momento. Tente novamente em instantes.',
      },
    };
  }
  return {
    status: 500,
    body: {
      error: 'internal_error',
      message: 'Erro interno inesperado.',
    },
  };
}
