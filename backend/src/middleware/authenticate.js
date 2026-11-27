import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../modules/users/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (payload.type !== 'access' || !payload.sub) {
    throw new ApiError(401, 'Invalid authentication token');
  }

  const user = await User.findById(payload.sub).select('-passwordHash -refreshTokens');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is inactive or no longer exists');
  }

  req.user = user;
  next();
});

