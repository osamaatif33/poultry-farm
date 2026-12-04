import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET || 'farm-dev-secret-change-me';
export const JWT_EXPIRES_IN = '7d';

export function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}
