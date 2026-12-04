import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { signToken } from '../utils/token.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (name.length < 3) return res.status(400).json({ message: 'الاسم لازم يكون 3 حروف على الأقل' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ message: 'البريد الإلكتروني غير صحيح' });
    if (password.length < 6) return res.status(400).json({ message: 'كلمة السر لازم تكون 6 حروف أو أرقام على الأقل' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'البريد ده مستخدم بالفعل' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    return res.status(201).json({ token: signToken(user._id), user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'البريد الإلكتروني أو كلمة السر غير صحيحة' });
    }

    return res.json({ token: signToken(user._id), user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(401).json({ message: 'المستخدم غير موجود' });
    return res.json({ user: user.toSafeJSON() });
  } catch (err) {
    return next(err);
  }
});

export default router;
