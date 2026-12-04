import express from 'express';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import Expense from '../models/Expense.js';
import Revenue from '../models/Revenue.js';
import { requireAuth } from '../middleware/auth.js';
import { resolveRange, dayKey } from '../utils/dates.js';
import { EXPENSE_CATEGORIES, CATEGORY_COLORS } from '../constants.js';

const router = express.Router();
router.use(requireAuth);

const oid = (id) => new mongoose.Types.ObjectId(String(id));
const MONTH_FMT = { $dateToString: { format: '%Y-%m', date: '$date', timezone: 'UTC' } };

function monthLabel(key) {
  const date = new Date(`${key}-01T00:00:00Z`);
  return new Intl.DateTimeFormat('ar-EG', { month: 'long', timeZone: 'UTC' }).format(date);
}

async function buildReport(userId, query) {
  const user = oid(userId);
  const { from, to } = resolveRange(query);
  const range = { $gte: from, $lte: to };

  const [expenses, revenues, expenseByCategory, incomeByMonth, expenseByMonth] = await Promise.all([
    Expense.find({ user, date: range }).sort({ date: 1 }).lean(),
    Revenue.find({ user, date: range }).sort({ date: 1 }).lean(),
    Expense.aggregate([
      { $match: { user, date: range } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Revenue.aggregate([
      { $match: { user, date: range } },
      { $group: { _id: MONTH_FMT, total: { $sum: '$amount' } } },
    ]),
    Expense.aggregate([
      { $match: { user, date: range } },
      { $group: { _id: MONTH_FMT, total: { $sum: '$amount' } } },
    ]),
  ]);

  const items = [
    ...expenses.map((e) => ({
      id: e._id.toString(),
      type: 'expense',
      category: e.category,
      amount: e.amount,
      date: dayKey(e.date),
      note: e.note || '',
    })),
    ...revenues.map((r) => ({
      id: r._id.toString(),
      type: 'revenue',
      category: 'مبيعات',
      amount: r.amount,
      date: dayKey(r.date),
      note: r.note || '',
    })),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const income = revenues.reduce((sum, r) => sum + r.amount, 0);
  const expense = expenses.reduce((sum, e) => sum + e.amount, 0);
  const categoriesTotal = expenseByCategory.reduce((sum, c) => sum + c.total, 0) || 1;

  const categories = EXPENSE_CATEGORIES.map((category) => {
    const row = expenseByCategory.find((c) => c._id === category);
    return {
      category,
      total: row?.total || 0,
      count: row?.count || 0,
      percent: Math.round(((row?.total || 0) / categoriesTotal) * 1000) / 10,
      color: CATEGORY_COLORS[category],
    };
  })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  const incomeMap = new Map(incomeByMonth.map((r) => [r._id, r.total]));
  const expenseMap = new Map(expenseByMonth.map((r) => [r._id, r.total]));
  const keys = [...new Set([...incomeMap.keys(), ...expenseMap.keys()])].sort();
  const monthly = keys.map((key) => ({
    key,
    label: monthLabel(key),
    income: incomeMap.get(key) || 0,
    expense: expenseMap.get(key) || 0,
    net: (incomeMap.get(key) || 0) - (expenseMap.get(key) || 0),
  }));

  return {
    from: dayKey(from),
    to: dayKey(to),
    income,
    expense,
    net: income - expense,
    counts: { expenses: expenses.length, revenues: revenues.length, items: items.length },
    categories,
    monthly,
    items,
  };
}

router.get('/', async (req, res, next) => {
  try {
    res.json(await buildReport(req.userId, req.query));
  } catch (err) {
    next(err);
  }
});

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF157F4A' } };
const BORDER = { style: 'thin', color: { argb: 'FFD7DDE5' } };
const MONEY_FMT = '#,##0.00';

function styleHeader(row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
    cell.fill = HEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
  });
  row.height = 26;
}

function styleBody(ws, fromRow) {
  ws.eachRow((row, index) => {
    if (index < fromRow) return;
    row.eachCell((cell) => {
      cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    });
  });
}

router.get('/excel', async (req, res, next) => {
  try {
    const report = await buildReport(req.userId, req.query);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'مزرعة الدواجن';
    wb.created = new Date();

    const summary = wb.addWorksheet('الملخص', { views: [{ rightToLeft: true }] });
    summary.columns = [{ width: 26 }, { width: 22 }, { width: 30 }];
    summary.addRow(['تقرير دخل ومصروفات مزرعة الدواجن']).font = { bold: true, size: 16, color: { argb: 'FF157F4A' } };
    summary.addRow([`الفترة: من ${report.from} إلى ${report.to}`]).font = { size: 12, color: { argb: 'FF5B6B7B' } };
    summary.addRow([]);

    const kpiHeader = summary.addRow(['البند', 'المبلغ (ج.م)', 'ملاحظة']);
    styleHeader(kpiHeader);
    const kpiRows = [
      ['إجمالي الإيرادات', report.income, `${report.counts.revenues} عملية بيع`],
      ['إجمالي المصروفات', report.expense, `${report.counts.expenses} مصروف`],
      ['صافي الربح', report.net, report.net >= 0 ? 'ربح' : 'خسارة'],
    ];
    kpiRows.forEach(([label, value, note]) => {
      const row = summary.addRow([label, value, note]);
      row.getCell(2).numFmt = MONEY_FMT;
      row.font = { bold: true };
    });
    styleBody(summary, 5);

    summary.addRow([]);
    const catHeader = summary.addRow(['تصنيف المصروف', 'الإجمالي (ج.م)', 'النسبة من المصروفات']);
    styleHeader(catHeader);
    report.categories.forEach((c) => {
      const row = summary.addRow([c.category, c.total, `${c.percent}%`]);
      row.getCell(2).numFmt = MONEY_FMT;
    });
    styleBody(summary, catHeader.number + 1);

    const expensesSheet = wb.addWorksheet('المصروفات', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] });
    expensesSheet.columns = [
      { header: 'التاريخ', key: 'date', width: 14 },
      { header: 'التصنيف', key: 'category', width: 14 },
      { header: 'المبلغ (ج.م)', key: 'amount', width: 16 },
      { header: 'ملاحظة', key: 'note', width: 46 },
    ];
    styleHeader(expensesSheet.getRow(1));
    report.items
      .filter((i) => i.type === 'expense')
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .forEach((i) => {
        const row = expensesSheet.addRow({ date: i.date, category: i.category, amount: i.amount, note: i.note });
        row.getCell('amount').numFmt = MONEY_FMT;
      });
    expensesSheet.autoFilter = { from: 'A1', to: 'D1' };

    const revenueSheet = wb.addWorksheet('الإيرادات', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }] });
    revenueSheet.columns = [
      { header: 'التاريخ', key: 'date', width: 14 },
      { header: 'المبلغ (ج.م)', key: 'amount', width: 16 },
      { header: 'ملاحظة', key: 'note', width: 46 },
    ];
    styleHeader(revenueSheet.getRow(1));
    report.items
      .filter((i) => i.type === 'revenue')
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .forEach((i) => {
        const row = revenueSheet.addRow({ date: i.date, amount: i.amount, note: i.note });
        row.getCell('amount').numFmt = MONEY_FMT;
      });
    revenueSheet.autoFilter = { from: 'A1', to: 'C1' };

    const filename = `تقرير-المزرعة-${report.from}-${report.to}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="farm-report.xlsx"; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
});

export default router;
