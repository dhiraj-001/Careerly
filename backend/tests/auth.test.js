import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app, registerAndLogin } from './helpers.js';

describe('Authentication & User Profile', () => {
  it('registers a new user and normalizes email to lowercase without exposing passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ADA@Example.COM',
      password: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('ada@example.com');
    expect(res.body.data.user.timezone).toBe('Asia/Kolkata');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.user.refreshTokens).toBeUndefined();
    expect(res.body.data.tokens.accessToken).toBeTruthy();
    expect(res.body.data.tokens.refreshToken).toBeTruthy();
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerAndLogin({ email: 'dup@example.com' });
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate User',
      email: 'DUP@example.com',
      password: 'Password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    const { payload } = await registerAndLogin({
      email: 'login@example.com',
      password: 'Password123',
    });

    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: payload.email,
      password: 'Password123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.tokens.accessToken).toBeTruthy();

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: payload.email,
      password: 'WrongPassword1',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.success).toBe(false);
  });

  it('rejects protected routes without a token or with an invalid/expired token', async () => {
    const noToken = await request(app).get('/api/v1/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badToken.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', type: 'access' },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: '-10s' }
    );
    const expiredRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
  });

  it('supports profile fetch, update, refresh rotation, password change, and logout', async () => {
    const { accessToken, refreshToken } = await registerAndLogin({
      email: 'profile@example.com',
      password: 'Password123',
    });

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('profile@example.com');

    const updateRes = await request(app)
      .patch('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentLocation: 'Bengaluru, India',
        skills: ['Node.js', 'MongoDB'],
        timezone: 'America/New_York',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.timezone).toBe('America/New_York');
    expect(updateRes.body.data.skills).toEqual(['Node.js', 'MongoDB']);

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    const rotatedRefresh = refreshRes.body.data.tokens.refreshToken;
    expect(rotatedRefresh).not.toBe(refreshToken);

    // Reusing old refresh token must fail and revoke active sessions
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(reuseRes.status).toBe(401);

    const changePwRes = await request(app)
      .patch('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      });
    expect(changePwRes.status).toBe(200);

    const newLoginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'profile@example.com',
      password: 'NewPassword456',
    });
    expect(newLoginRes.status).toBe(200);

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${newLoginRes.body.data.tokens.accessToken}`)
      .send({ refreshToken: newLoginRes.body.data.tokens.refreshToken });
    expect(logoutRes.status).toBe(200);
  });
});

