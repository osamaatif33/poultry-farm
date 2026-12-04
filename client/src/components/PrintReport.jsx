import { forwardRef } from 'react';
import { currency, fmtDate, money } from '../format.js';

const moneyFmt = (value) => currency(value, { decimals: 2 });
const signedFmt = (value, type) =>
  `\u2066${type === 'revenue' ? '+' : '\u2212'}${money(value, { decimals: 2 })}\u2069`;

const PrintReport = forwardRef(function PrintReport({ report }, ref) {
  if (!report) return <div ref={ref} />;

  const today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="print-holder" aria-hidden="true">
      <div className="print-doc" ref={ref} dir="rtl">
        <div className="print-head">
          <div>
            <h1>تقرير دخل ومصروفات مزرعة الدواجن</h1>
            <p>
              الفترة: من {fmtDate(report.from)} إلى {fmtDate(report.to)}
            </p>
          </div>
          <div className="print-brand">
            <span className="print-logo">مزرعتي</span>
            <small>نظام إدارة المزرعة</small>
          </div>
        </div>

        <div className="print-kpis">
          <div className="print-kpi">
            <span>إجمالي الإيرادات</span>
            <strong style={{ color: '#157f4a' }}>{moneyFmt(report.income)}</strong>
          </div>
          <div className="print-kpi">
            <span>إجمالي المصروفات</span>
            <strong style={{ color: '#c0392b' }}>{moneyFmt(report.expense)}</strong>
          </div>
          <div className="print-kpi">
            <span>صافي الربح</span>
            <strong style={{ color: '#1b2a22' }}>{moneyFmt(report.net)}</strong>
          </div>
        </div>

        <h2 className="print-section">المصروفات حسب التصنيف</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>التصنيف</th>
              <th>عدد العمليات</th>
              <th>الإجمالي</th>
              <th>النسبة</th>
            </tr>
          </thead>
          <tbody>
            {report.categories.map((category) => (
              <tr key={category.category}>
                <td>{category.category}</td>
                <td>{category.count}</td>
                <td>{moneyFmt(category.total)}</td>
                <td>{category.percent}%</td>
              </tr>
            ))}
            <tr className="print-total">
              <td>الإجمالي</td>
              <td>{report.counts.expenses}</td>
              <td>{moneyFmt(report.expense)}</td>
              <td>100%</td>
            </tr>
          </tbody>
        </table>

        <h2 className="print-section">تفاصيل العمليات ({report.items.length})</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>النوع</th>
              <th>التصنيف</th>
              <th>الملاحظة</th>
              <th>المبلغ</th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item) => (
              <tr key={`${item.type}-${item.id}`}>
                <td>{fmtDate(item.date)}</td>
                <td>{item.type === 'revenue' ? 'إيراد' : 'مصروف'}</td>
                <td>{item.category}</td>
                <td>{item.note || '—'}</td>
                <td style={{ color: item.type === 'revenue' ? '#157f4a' : '#c0392b' }}>
                  {signedFmt(item.amount, item.type)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-foot">
          <span>تم إنشاء التقرير بتاريخ {today}</span>
          <span>مزرعتي - إدارة دخل ومصروفات مزرعة الدواجن</span>
        </div>
      </div>
    </div>
  );
});

export default PrintReport;
