import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response } from 'express';

const mockUserFindFirst = vi.fn();
const mockUserUpdate = vi.fn();
const mockHistoryCreate = vi.fn();
const mockTransaction = vi.fn();

vi.mock('../prisma-client', () => ({
  default: {
    user: {
      findFirst: (...args: unknown[]) => mockUserFindFirst(...args),
    },
    $transaction: (cb: (tx: unknown) => Promise<unknown>) => mockTransaction(cb),
  },
}));

vi.mock('bcrypt', () => ({
  default: {
    compare: vi.fn(),
    hash: vi.fn().mockResolvedValue('hashed-new-password'),
  },
}));

import { authController } from './auth.controller';

function createMockResponse() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status: vi.fn().mockImplementation(function (this: { statusCode: number }, code: number) {
      this.statusCode = code;
      return this;
    }),
    json: vi.fn().mockImplementation(function (this: { body: unknown }, payload: unknown) {
      this.body = payload;
      return this;
    }),
  };
  return res as unknown as Response & { statusCode: number; body: unknown };
}

describe('AuthController.resetPassword', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction.mockImplementation(async (cb) =>
      cb({
        user: { update: mockUserUpdate },
        passwordChangeHistory: { create: mockHistoryCreate },
      }),
    );
  });

  it('returns 400 when email is invalid or password is shorter than 6 characters', async () => {
    const req = { body: { email: 'invalid-email', newPassword: '123' } } as Request;
    const res = createMockResponse();

    await authController.resetPassword(req, res);

    expect(res.statusCode).toBe(400);
    expect(mockUserFindFirst).not.toHaveBeenCalled();
  });

  it('returns 404 when no user matches the email', async () => {
    mockUserFindFirst.mockResolvedValue(null);
    const req = { body: { email: 'unknown@mirapay.local', newPassword: 'NewPassword1!' } } as Request;
    const res = createMockResponse();

    await authController.resetPassword(req, res);

    expect(res.statusCode).toBe(404);
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it('returns 403 when the account is disabled without modifying password or history', async () => {
    mockUserFindFirst.mockResolvedValue({
      id: 'user-disabled',
      email: 'disabled@mirapay.local',
      isActive: false,
    });
    const req = { body: { email: 'disabled@mirapay.local', newPassword: 'NewPassword1!' } } as Request;
    const res = createMockResponse();

    await authController.resetPassword(req, res);

    expect(res.statusCode).toBe(403);
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockUserUpdate).not.toHaveBeenCalled();
    expect(mockHistoryCreate).not.toHaveBeenCalled();
  });

  it('updates password and creates a dated PasswordChangeHistory entry for each reset', async () => {
    const firstDate = new Date('2026-12-13T10:00:00.000Z');
    const secondDate = new Date('2026-12-13T12:00:00.000Z');

    mockUserFindFirst.mockResolvedValue({
      id: 'user-1',
      email: 'alice@mirapay.local',
      isActive: true,
    });
    mockUserUpdate.mockResolvedValue({ id: 'user-1' });
    mockHistoryCreate
      .mockResolvedValueOnce({ id: 'hist-1', userId: 'user-1', changedAt: firstDate, reason: 'FORGOT_PASSWORD' })
      .mockResolvedValueOnce({ id: 'hist-2', userId: 'user-1', changedAt: secondDate, reason: 'FORGOT_PASSWORD' });

    const req1 = { body: { email: 'alice@mirapay.local', newPassword: 'NewPassword1!' } } as Request;
    const res1 = createMockResponse();
    await authController.resetPassword(req1, res1);

    expect(res1.statusCode).toBe(200);
    expect(res1.body).toEqual({
      message: 'Mot de passe réinitialisé avec succès',
      changedAt: firstDate,
    });

    const req2 = { body: { email: 'alice@mirapay.local', newPassword: 'NewPassword2!' } } as Request;
    const res2 = createMockResponse();
    await authController.resetPassword(req2, res2);

    expect(res2.statusCode).toBe(200);
    expect(res2.body).toEqual({
      message: 'Mot de passe réinitialisé avec succès',
      changedAt: secondDate,
    });
    expect(mockUserUpdate).toHaveBeenCalledTimes(2);
    expect(mockHistoryCreate).toHaveBeenCalledTimes(2);
    expect(mockHistoryCreate).toHaveBeenNthCalledWith(1, {
      data: { userId: 'user-1', reason: 'FORGOT_PASSWORD' },
    });
    expect(mockHistoryCreate).toHaveBeenNthCalledWith(2, {
      data: { userId: 'user-1', reason: 'FORGOT_PASSWORD' },
    });
  });
});
