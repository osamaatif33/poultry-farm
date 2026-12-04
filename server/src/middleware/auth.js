import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../utils/token.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'مطلوب تسجيل الدخول' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.sub;
    return next();
  } catch {
    return res.status(401).json({ message: 'الجلسة منتهية، برجاء تسجيل الدخول مرة أخرى' });
  }
}
