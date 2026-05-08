import { describe, it, expect } from 'vitest';
import {
  BadRequestError,
  NotFoundError,
  ProviderError,
  ValidationError,
  toErrorPayload,
} from '../../../src/lib/httpError';

describe('toErrorPayload', () => {
  it('maps BadRequestError to 400 invalid_input', () => {
    const result = toErrorPayload(new BadRequestError('campo ausente', { path: 'q' }));
    expect(result.status).toBe(400);
    expect(result.body.error).toBe('invalid_input');
    expect(result.body.message).toBe('campo ausente');
    expect(result.body.details).toEqual({ path: 'q' });
  });

  it('maps ValidationError to 422 invalid_input', () => {
    const result = toErrorPayload(new ValidationError('q < 2 chars'));
    expect(result.status).toBe(422);
    expect(result.body.error).toBe('invalid_input');
  });

  it('maps NotFoundError to 404', () => {
    const result = toErrorPayload(new NotFoundError('cidade não encontrada'));
    expect(result.status).toBe(404);
    expect(result.body.error).toBe('not_found');
  });

  it('maps ProviderError to 502 with friendly message', () => {
    const result = toErrorPayload(new ProviderError('http_error', 'upstream 500', 500));
    expect(result.status).toBe(502);
    expect(result.body.error).toBe('provider_unavailable');
    expect(result.body.message).toMatch(/Não foi possível/);
  });

  it('maps unknown errors to 500 internal_error', () => {
    const result = toErrorPayload(new Error('boom'));
    expect(result.status).toBe(500);
    expect(result.body.error).toBe('internal_error');
  });
});
