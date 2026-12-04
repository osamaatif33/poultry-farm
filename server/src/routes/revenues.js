import express from 'express';
import mongoose from 'mongoose';
import Revenue from '../models/Revenue.js';
import { requireAuth } from '../middleware/auth.js';
import { parseDay, endOfDay } from '../utils/dates.js';

const router = express.Router();
router.use(requireAuth);

function buildFilter(userId, query) {
  const filter = { user: userId };
  const from = parseDay(query.from);
  const to = parseDay(query.to);
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = from;
    if (to) filter.date.$lte = endOfDay(to);
  }
  if (query.q) {
    filter.note = { $regex: String(query.q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  return filter;
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 10));
    const filter = buildFilter(req.userId, req.query);

    const [items, total, sum] = await Promise.all([
      Revenue.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Revenue.countDocuments(filter),
      Revenue.aggregate([
        { $match: { ...filter, user: new mongoose.Types.ObjectId(String(req.userId)) } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      items: items.map((r) => ({
        id: r._id.toString(),
        amount: r.amount,
        date: r.date.toISOString().slice(0, 10),
        note: r.note,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      summary: { total: sum[0]?.total || 0 },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const date = parseDay(req.body.date);
    const note = String(req.body.note || '').trim();

    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'المبلغ لازم يكون رقم أكبر من صفر' });
    if (!date) return res.status(400).json({ message: 'التاريخ غير صحيح' });

    const revenue = await Revenue.create({ user: req.userId, amount, date, note });
    res.status(201).json({
      item: { id: revenue._id.toString(), amount, date: revenue.date.toISOString().slice(0, 10), note },
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    const date = parseDay(req.body.date);
    const note = String(req.body.note || '').trim();

    if (!Number.isFinite(amount) || amount <= 0) return res.status(400).json({ message: 'المبلغ لازم يكون رقم أكبر من صفر' });
    if (!date) return res.status(400).json({ message: 'التاريخ غير صحيح' });

    const revenue = await Revenue.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { amount, date, note },
      { new: true }
    );
    if (!revenue) return res.status(404).json({ message: 'الإيراد غير موجود' });

    res.json({
      item: {
        id: revenue._id.toString(),
        amount: revenue.amount,
        date: revenue.date.toISOString().slice(0, 10),
        note: revenue.note,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await Revenue.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) return res.status(404).json({ message: 'الإيراد غير موجود' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
