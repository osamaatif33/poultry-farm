import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { errorMessage } from '../api.js';
import Icon from '../components/Icons.jsx';
import { currency, fmtDate, money, percentChange } from '../format.js';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{label}</strong>
      {payload.map((item) => (
        <div key={item.dataKey} className="chart-tooltip-row">
          <span className="dot" style={{ background: item.color }} />
          <span>{item.name}</span>
          <b>{currency(item.value)}</b>
        </div>
      ))}
    </div>
  );
}

function StatCard({ tone, icon, label, value, hint, trend }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon">
          <Icon name={icon} size={20} />
        </span>
        {trend ? (
          <span className={`trend ${trend.value >= 0 ? 'up' : 'down'}`}>
            <Icon name={trend.value >= 0 ? 'trendUp' : 'trendDown'} size={14} />
            {Math.abs(trend.value)}%
          </span>
        ) : null}
      </div>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard', { params: { months: 6 } })
      .then(({ data: payload }) => setData(payload))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const chartData = useMemo(() => (data?.monthly || []).map((m) => ({ ...m, label: m.label })), [data]);
  const categories = (data?.categories || []).filter((c) => c.total > 0);

  if (error) {
    return (
      <div className="empty-state">
        <Icon name="alert" size={28} />
        <h3>{error}</h3>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="skeleton-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton-card" />
        ))}
        <div className="skeleton-card wide" />
      </div>
    );
  }

  const { totals, currentMonth, previousMonth, recent } = data;
  const netTrend = percentChange(currentMonth.net, previousMonth.net);

  return (
    <div className="stack">
      <div className="stats-grid">
        <StatCard
          tone="green"
          icon="revenues"
          label="إجمالي الإيرادات"
          value={currency(totals.income)}
          hint="كل المبيعات المسجلة"
        />
        <StatCard
          tone="red"
          icon="expenses"
          label="إجمالي المصروفات"
          value={currency(totals.expense)}
          hint="علف، أدوية، عمالة، كهرباء"
        />
        <StatCard
          tone="amber"
          icon="wallet"
          label="صافي الربح"
          value={currency(totals.net)}
          hint={totals.net >= 0 ? 'المزرعة في ربح' : 'المزرعة في خسارة'}
        />
        <StatCard
          tone="blue"
          icon="trendUp"
          label={`صافي ${currentMonth.label}`}
          value={currency(currentMonth.net)}
          hint={`مقارنة بـ ${previousMonth.label}`}
          trend={{ value: netTrend }}
        />
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>مقارنة شهرية</h2>
              <p>الدخل والمصروف وصافي الربح آخر 6 شهور</p>
            </div>
            <div className="legend">
              <span><i className="dot" style={{ background: '#157f4a' }} />إيرادات</span>
              <span><i className="dot" style={{ background: '#e05252' }} />مصروفات</span>
              <span><i className="dot" style={{ background: '#f0a02a' }} />الصافي</span>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 8, left: 8, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#e8eeea" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#6b7b74', fontSize: 13 }} />
                <YAxis
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  width={64}
                  tick={{ fill: '#6b7b74', fontSize: 12 }}
                  tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 1000)}k` : value)}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(21,127,74,0.06)' }} />
                <Bar dataKey="income" name="إيرادات" fill="#157f4a" radius={[8, 8, 0, 0]} maxBarSize={26} />
                <Bar dataKey="expense" name="مصروفات" fill="#e05252" radius={[8, 8, 0, 0]} maxBarSize={26} />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="الصافي"
                  stroke="#f0a02a"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#fff', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div>
              <h2>توزيع المصروفات</h2>
              <p>حسب التصنيف من كل الفترات</p>
            </div>
          </div>
          <div className="donut-wrap">
            <div className="donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="total"
                    nameKey="category"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={2}
                    stroke="#fff"
                    strokeWidth={2}
                  >
                    {categories.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [currency(value), name]}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e3e9e6', fontFamily: 'inherit' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <span>إجمالي المصروف</span>
                <strong>{money(totals.expense)}</strong>
                <small>ج.م</small>
              </div>
            </div>
            <ul className="cat-list">
              {categories.map((item) => (
                <li key={item.category}>
                  <span className="dot" style={{ background: item.color }} />
                  <span className="cat-name">{item.category}</span>
                  <span className="cat-value">{money(item.total)}</span>
                  <span className="cat-percent">{item.percent}%</span>
                </li>
              ))}
            </ul>
          </div>
          {categories.length ? (
            <p className="insight">
              <Icon name="alert" size={15} />
              أكبر بند مصروفات: {categories[0].category} بنسبة {categories[0].percent}% من إجمالي المصروفات.
            </p>
          ) : null}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>آخر العمليات</h2>
            <p>أحدث المصروفات والإيرادات المسجلة</p>
          </div>
          <Link to="/expenses" className="btn btn-ghost btn-sm">
            كل العمليات
          </Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>النوع</th>
                <th>التصنيف</th>
                <th>التاريخ</th>
                <th>الملاحظة</th>
                <th className="num">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((row) => (
                <tr key={`${row.type}-${row.id}`}>
                  <td>
                    <span className={`badge ${row.type === 'revenue' ? 'badge-green' : 'badge-red'}`}>
                      {row.type === 'revenue' ? 'إيراد' : 'مصروف'}
                    </span>
                  </td>
                  <td>{row.category}</td>
                  <td className="muted">{fmtDate(row.date)}</td>
                  <td className="muted">{row.note || '—'}</td>
                  <td className={`num strong ${row.type === 'revenue' ? 'text-green' : 'text-red'}`}>
                    {row.type === 'revenue' ? '+' : '−'}
                    {money(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
