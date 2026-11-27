import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../users/user.model.js';

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 6 : 10;
const MAX_ACTIVE_REFRESH_TOKENS = 10;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueTokens(userId) {
  const accessToken = jwt.sign(
    { sub: String(userId), type: 'access' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    { sub: String(userId), type: 'refresh', jti: crypto.randomUUID() },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );

  const decodedRefresh = jwt.decode(refreshToken);
  const expiresAt = new Date(decodedRefresh.exp * 1000);

  return { accessToken, refreshToken, expiresAt };
}

function sanitizeUser(user) {
  return user.toJSON();
}

export async function registerUser({ name, email, password, timezone }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = new User({
    name,
    email,
    passwordHash,
    timezone: timezone || env.DEFAULT_TIMEZONE,
  });

  const tokens = issueTokens(user._id);
  user.refreshTokens.push({
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
  });

  await user.save();

  return {
    user: sanitizeUser(user),
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokens');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const now = new Date();
  user.refreshTokens = user.refreshTokens.filter((entry) => entry.expiresAt > now);

  const tokens = issueTokens(user._id);
  user.refreshTokens.push({
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
  });

  if (user.refreshTokens.length > MAX_ACTIVE_REFRESH_TOKENS) {
    user.refreshTokens = user.refreshTokens.slice(-MAX_ACTIVE_REFRESH_TOKENS);
  }

  await user.save();

  return {
    user: sanitizeUser(user),
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
  };
}

export async function refreshAuthTokens(refreshToken) {
  let payload;
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is inactive or no longer exists');
  }

  const incomingHash = hashToken(refreshToken);
  const now = new Date();
  const matchingIndex = user.refreshTokens.findIndex(
    (entry) => entry.tokenHash === incomingHash && entry.expiresAt > now
  );

  if (matchingIndex === -1) {
    // Possible refresh token reuse: revoke all active refresh sessions
    user.refreshTokens = [];
    await user.save();
    throw new ApiError(401, 'Refresh token has been revoked or expired');
  }

  user.refreshTokens.splice(matchingIndex, 1);
  user.refreshTokens = user.refreshTokens.filter((entry) => entry.expiresAt > now);

  const tokens = issueTokens(user._id);
  user.refreshTokens.push({
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
  });

  await user.save();

  return {
    tokens: {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
    },
  };
}

export async function logoutUser(userId, { refreshToken, all } = {}) {
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (all || !refreshToken) {
    user.refreshTokens = [];
  } else {
    const targetHash = hashToken(refreshToken);
    user.refreshTokens = user.refreshTokens.filter((entry) => entry.tokenHash !== targetHash);
  }

  await user.save();
}

export async function updateProfile(userId, updates) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return sanitizeUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash +refreshTokens');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  // Invalidate existing refresh tokens on password change
  user.refreshTokens = [];
  await user.save();
}

