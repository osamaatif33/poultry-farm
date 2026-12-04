import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api.js';
import Icon from '../components/Icons.jsx';
import DateField from '../components/DateField.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { currency, fmtDate, money, todayISO } from '../format.js';

const EMPTY_FORM = { amount: '', date: todayISO(), note: '' };

export default function Revenues() {
  const [filters, setFilters] = useState({ from: '', to: '', q: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, summary: { total: 0 } });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: payload } = await api.get('/revenues', { params: { ...filters, page, limit: 8 } });
      setData(payload);
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, page, toast.show]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(item) {
    setForm({ amount: String(item.amount), date: item.date, note: item.note || '' });
    setFormError('');
    setModal({ mode: 'edit', item });
  }

  async function save(event) {
    event.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) return setFormError('اكتب مبلغ أكبر من صفر');
    if (!form.date) return setFormError('اختار تاريخ البيع');

    setBusy(true);
    try {
      const payload = { ...form, amount };
      if (modal.mode === 'edit') {
        await api.put(`/revenues/${modal.item.id}`, payload);
        toast.show('تم تحديث الإيراد');
      } else {
        await api.post('/revenues', payload);
        toast.show('تم إضافة الإيراد');
      }
      setModal(null);
      await load();
      return undefined;
    } catch (err) {
      setFormError(errorMessage(err));
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`تحذف إيراد بمبلغ ${money(item.amount)} ج.م؟`)) return;
    try {
      await api.delete(`/revenues/${item.id}`);
      toast.show('تم حذف الإيراد');
      await load();
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    }
  }

  return (
    <div className="stack">
      <section className="card toolbar">
        <div className="filters">
          <div className="filter-item">
            <label htmlFor="rfrom">من تاريخ</label>
            <DateField
              id="rfrom"
              value={filters.from}
              onChange={(event) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, from: event.target.value }));
              }}
            />
          </div>
          <div className="filter-item">
            <label htmlFor="rto">إلى تاريخ</label>
            <DateField
              id="rto"
              value={filters.to}
              onChange={(event) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, to: event.target.value }));
              }}
            />
          </div>
          <div className="filter-item grow">
            <label htmlFor="rq">بحث</label>
            <div className="input-wrap">
              <Icon name="search" size={17} />
              <input
                id="rq"
                placeholder="ابحث في الملاحظات..."
                value={filters.q}
                onChange={(event) => {
                  setPage(1);
                  setFilters((prev) => ({ ...prev, q: event.target.value }));
                }}
              />
            </div>
          </div>
        </div>
        <div className="toolbar-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setFilters({ from: '', to: '', q: '' });
              setPage(1);
            }}
          >
            <Icon name="filter" size={17} />
            تفريغ الفلتر
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Icon name="plus" size={18} />
            إضافة إيراد
          </button>
        </div>
      </section>

      <div className="mini-stats">
        <div className="mini-stat">
          <span>إجمالي الإيرادات في الفلتر</span>
          <strong className="text-green">{currency(data.summary.total)}</strong>
        </div>
        <div className="mini-stat">
          <span>عدد عمليات البيع</span>
          <strong>{money(data.total)}</strong>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>سجل الإيرادات</h2>
            <p>كل عمليات بيع المزرعة</p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th className="col-note">الملاحظة</th>
                <th className="num">المبلغ</th>
                <th className="actions-col">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="table-loading">
                    بنجيب البيانات...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="table-empty">
                    مفيش إيرادات في الفترة دي
                  </td>
                </tr>
              ) : (
                data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="muted">{fmtDate(item.date)}</td>
                    <td className="col-note">{item.note || '—'}</td>
                    <td className="num strong text-green">{money(item.amount)}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="icon-btn" title="تعديل" onClick={() => openEdit(item)}>
                          <Icon name="edit" size={16} />
                        </button>
                        <button type="button" className="icon-btn danger" title="حذف" onClick={() => remove(item)}>
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span className="muted">
            صفحة {data.page} من {data.pages} — {money(data.total)} عملية
          </span>
          <div className="pagination-btns">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              السابق
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={page >= data.pages}
              onClick={() => setPage((prev) => Math.min(data.pages, prev + 1))}
            >
              التالي
            </button>
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(modal)}
        title={modal?.mode === 'edit' ? 'تعديل إيراد' : 'إضافة إيراد جديد'}
        subtitle="سجّل عملية بيع بتاريخها ومبلغها"
        onClose={() => setModal(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              إلغاء
            </button>
            <button type="submit" form="revenue-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'بنحفظ...' : 'حفظ الإيراد'}
            </button>
          </>
        }
      >
        <form id="revenue-form" onSubmit={save} className="form-stack">
          <div className="form-row">
            <div>
              <label className="field-label" htmlFor="ramount">
                المبلغ (ج.م)
              </label>
              <input
                id="ramount"
                type="number"
                min="1"
                step="0.01"
                placeholder="مثال: 28500"
                value={form.amount}
                onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="rdate">
                تاريخ البيع
              </label>
              <DateField
                id="rdate"
                value={form.date}
                onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="rnote">
              ملاحظة (اختياري)
            </label>
            <textarea
              id="rnote"
              rows={3}
              maxLength={300}
              placeholder="مثال: بيع 1150 كتكوت تسمين"
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
            />
          </div>
          {formError ? (
            <div className="form-error">
              <Icon name="alert" size={16} />
              {formError}
            </div>
          ) : null}
        </form>
      </Modal>

      {toast.node}
    </div>
  );
}
