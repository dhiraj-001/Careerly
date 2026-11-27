import { normalizeApiError } from '../src/api/client';

describe('API Error Normalization', () => {
  it('normalizes network unavailability without leaking raw internals', () => {
    const err = normalizeApiError({ message: 'Network Error' });
    expect(err.isNormalizedApiError).toBe(true);
    expect(err.isNetworkError).toBe(true);
    expect(err.status).toBe(0);
    expect(err.message).toMatch(/Unable to reach the server/i);
  });

  it('normalizes request timeout', () => {
    const err = normalizeApiError({ code: 'ECONNABORTED' });
    expect(err.isTimeout).toBe(true);
    expect(err.message).toMatch(/timed out/i);
  });

  it('preserves 409/422 validation details and hides 500 server internals', () => {
    const validationErr = normalizeApiError({
      response: {
        status: 422,
        data: {
          message: 'Validation failed',
          errors: [{ field: 'email', message: 'Invalid email' }],
        },
      },
    });
    expect(validationErr.status).toBe(422);
    expect(validationErr.errors).toHaveLength(1);

    const serverErr = normalizeApiError({
      response: {
        status: 500,
        data: { message: 'MongoError: stack trace here' },
      },
    });
    expect(serverErr.status).toBe(500);
    expect(serverErr.message).toBe('Server error. Please try again in a moment.');
  });
});

