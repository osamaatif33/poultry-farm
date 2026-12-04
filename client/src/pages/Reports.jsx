import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../api.js';
import DateField from '../components/DateField.jsx';
import Icon from '../components/Icons.jsx';
import PrintReport from '../components/PrintReport.jsx';
import { useToast } from '../components/Toast.jsx';
import { currency, fmtDate, money } from '../format.js';
import { downloadBlob, exportNodeToPDF } from '../utils/pdf.js';

function iso(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

function rangeFor(kind) {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const today = now.getUTCDate();

  if (kind === 'month') return { from: iso(year, month, 1), to: iso(year, month, today) };
  if (kind === 'prev') return { from: iso(year, month - 1, 1), to: iso(year, month, 0) };
  if (kind === 'year') return { from: iso(year, 0, 1), to: iso(year, month, today) };
  return { from: iso(year, month - 2, 1), to: iso(year, month, today) };
}

const QUICK = [
  { key: 'month', label: 'هذا الشهر' },
  { key: 'prev', label: 'الشهر الماضي' },
  { key: 'quarter', label: 'آخر 3 شهور' },
  { key: 'year', label: 'هذا العام' },
];

export default function Reports() {
  const [range, setRange] = useState(() => rangeFor('quarter'));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const printRef = useRef(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports', { params: range });
      setReport(data);
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [range, toast.show]);

  useEffect(() => {
    load();
  }, [load]);

  async function exportExcel() {
    setExporting('excel');
    try {
      const response = await api.get('/reports/excel', { params: range, responseType: 'blob' });
      downloadBlob(response.data, `farm-report-${range.from}_${range.to}.xlsx`);
      toast.show('تم تنزيل ملف Excel بكل العمليات');
    } catch (err) {
      toast.show(errorMessage(err, 'التصدير فشل، جرب تاني'), 'error');
    } finally {
      setExporting('');
    }
  }

  async function exportPdf() {
    setExporting('pdf');
    try {
      await new Promise((resolve) => setTimeout(resolve, 50));
      await exportNodeToPDF(printRef.current, `farm-report-${range.from}_${range.to}.pdf`);
      toast.show('تم تنزيل ملف PDF');
    } catch (err) {
      toast.show('التصدير فشل، جرب تاني', 'error');
    } finally {
      setExporting('');
    }
  }

  const items = report?.items || [];
  const visibleItems = items.slice(0, 12);

  return (
    <div className="stack">
      <section className="card toolbar">
        <div className="filters">
          <div className="filter-item">
            <label htmlFor="from">من تاريخ</label>
            <DateField
              id="from"
              value={range.from}
              onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))}
            />
          </div>
          <div className="filter-item">
            <label htmlFor="to">إلى تاريخ</label>
            <DateField
              id="to"
              value={range.to}
              onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))}
            />
          </div>
          <div className="filter-item grow">
            <span className="field-label">فترات سريعة</span>
            <div className="quick-ranges">
              {QUICK.map((item) => {
                const preset = rangeFor(item.key);
                const active = preset.from === range.from && preset.to === range.to;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`chip-btn ${active ? 'selected' : ''}`}
                    onClick={() => setRange(preset)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="toolbar-actions">
          <span className="range-chip">
            <Icon name="calendar" size={16} />
            <span dir="ltr">
              {fmtDate(range.from)} — {fmtDate(range.to)}
            </span>
          </span>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card tone-green">
          <div className="stat-top">
            <span className="stat-icon"><Icon name="revenues" size={20} /></span>
          </div>
          <span className="stat-label">إيرادات الفترة</span>
          <strong className="stat-value">{currency(report?.income || 0)}</strong>
          <span className="stat-hint">{report?.counts.revenues || 0} عملية بيع</span>
        </div>
        <div className="stat-card tone-red">
          <div className="stat-top">
            <span className="stat-icon"><Icon name="expenses" size={20} /></span>
          </div>
          <span className="stat-label">مصروفات الفترة</span>
          <strong className="stat-value">{currency(report?.expense || 0)}</strong>
          <span className="stat-hint">{report?.counts.expenses || 0} مصروف</span>
        </div>
        <div className="stat-card tone-amber">
          <div className="stat-top">
            <span className="stat-icon"><Icon name="wallet" size={20} /></span>
          </div>
          <span className="stat-label">صافي الفترة</span>
          <strong className="stat-value">{currency(report?.net || 0)}</strong>
          <span className="stat-hint">{report && report.net >= 0 ? 'ربح' : 'خسارة'}</span>
        </div>
        <div className="stat-card tone-blue">
          <div className="stat-top">
            <span className="stat-icon"><Icon name="reports" size={20} /></span>
          </div>
          <span className="stat-label">عدد العمليات</span>
          <strong className="stat-value">{money(report?.counts.items || 0)}</strong>
          <span className="stat-hint">داخل الفترة المحددة</span>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>المصروفات حسب التصنيف</h2>
              <p>نسبة كل تصنيف من إجمالي مصروفات الفترة</p>
            </div>
          </div>
          <ul className="bar-list">
            {(report?.categories || []).map((category) => (
              <li key={category.category}>
                <div className="bar-row">
                  <span className="bar-label">
                    <i className="dot" style={{ background: category.color }} />
                    {category.category}
                  </span>
                  <span className="bar-value">{currency(category.total)}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${Math.min(100, category.percent)}%`, background: category.color }} />
                </div>
                <span className="bar-percent">{category.percent}% من المصروفات — {category.count} عملية</span>
              </li>
            ))}
            {!report?.categories?.length ? <li className="muted">مفيش مصروفات في الفترة دي</li> : null}
          </ul>
        </section>

        <section className="card export-card">
          <div className="card-head">
            <div>
              <h2>تصدير التقرير</h2>
              <p>التصدير بيشمل الفترة المحددة فقط</p>
            </div>
          </div>

          <div className="export-options">
            <button type="button" className="export-btn" onClick={exportExcel} disabled={exporting === 'excel'}>
              <span className="export-ico excel"><Icon name="excel" size={22} /></span>
              <span className="export-text">
                <strong>تصدير Excel</strong>
                <small>ملف .xlsx بثلاث شيتات: الملخص، المصروفات، الإيرادات</small>
              </span>
              <Icon name="download" size={18} />
            </button>

            <button type="button" className="export-btn" onClick={exportPdf} disabled={exporting === 'pdf'}>
              <span className="export-ico pdf"><Icon name="pdf" size={22} /></span>
              <span className="export-text">
                <strong>تصدير PDF</strong>
                <small>تقرير جاهز للطباعة أو الإرسال للمحاسب</small>
              </span>
              <Icon name="download" size={18} />
            </button>
          </div>

          <div className="export-note">
            <Icon name="alert" size={16} />
            {exporting ? 'بنجهّز الملف، ثواني...' : 'بيتم تصدير كل العمليات في الفترة المختارة'}
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>تفاصيل العمليات</h2>
            <p>
              {loading ? 'بنحسب...' : `أول ${visibleItems.length} عملية من ${money(items.length)} في الفترة`}
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>النوع</th>
                <th>التصنيف</th>
                <th className="col-note">الملاحظة</th>
                <th className="num">المبلغ</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr key={`${item.type}-${item.id}`}>
                  <td className="muted">{fmtDate(item.date)}</td>
                  <td>
                    <span className={`badge ${item.type === 'revenue' ? 'badge-green' : 'badge-red'}`}>
                      {item.type === 'revenue' ? 'إيراد' : 'مصروف'}
                    </span>
                  </td>
                  <td>{item.category}</td>
                  <td className="muted col-note">{item.note || '—'}</td>
                  <td className={`num strong ${item.type === 'revenue' ? 'text-green' : 'text-red'}`}>
                    {item.type === 'revenue' ? '+' : '−'}
                    {money(item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <PrintReport ref={printRef} report={report} />
      {toast.node}
    </div>
  );
}
