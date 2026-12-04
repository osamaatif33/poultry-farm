import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDB } from './db.js';
import { seedDemoData } from './seed.js';
import authRoutes from './routes/auth.js';
import expenseRoutes from './routes/expenses.js';
import revenueRoutes from './routes/revenues.js';
import dashboardRoutes from './routes/dashboard.js';
import reportRoutes from './routes/reports.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/revenues', revenueRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);

app.use('/api', (req, res) => res.status(404).json({ message: 'المسار غير موجود' }));

// Serve the built React app (client/dist) when it exists.
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[error]', err.message);
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: 'البيانات المرسلة غير صحيحة' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'رقم العملية غير صحيح' });
  }
  return res.status(500).json({ message: 'حصل خطأ في السيرفر، جرب تاني' });
});

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  await connectDB();
  await seedDemoData();
  app.listen(PORT, () => {
    console.log(`[server] running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] failed to start', err);
  process.exit(1);
});
