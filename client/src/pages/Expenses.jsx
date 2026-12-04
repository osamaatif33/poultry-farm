import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../api.js';
import Icon from '../components/Icons.jsx';
import DateField from '../components/DateField.jsx';
import Modal from '../components/Modal.jsx';
import { useToast } from '../components/Toast.jsx';
import { currency, fmtDate, money, todayISO } from '../format.js';

const CATEGORIES = ['علف', 'أدوية', 'عمالة', 'كهرباء', 'أخرى'];

const CATEGORY_TONE = {
  'علف': 'cat-feed',
  'أدوية': 'cat-med',
  'عمالة': 'cat-labor',
  'كهرباء': 'cat-power',
  'أخرى': 'cat-other',
};

const EMPTY_FORM = { category: 'علف', amount: '', date: todayISO(), note: '' };

export default function Expenses() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({ category: '', from: '', to: '', q: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, pages: 1, summary: { total: 0 } });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { mode: 'create' | 'edit', item }
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: payload } = await api.get('/expenses', {
        params: { ...filters, page, limit: 8 },
      });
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

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setForm(EMPTY_FORM);
      setModal({ mode: 'create' });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const average = useMemo(() => {
    if (!data.items.length) return 0;
    return Math.round(data.summary.total / Math.max(data.total, 1));
  }, [data]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormError('');
    setModal({ mode: 'create' });
  }

  function openEdit(item) {
    setForm({ category: item.category, amount: String(item.amount), date: item.date, note: item.note || '' });
    setFormError('');
    setModal({ mode: 'edit', item });
  }

  async function save(event) {
    event.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!form.category) return setFormError('اختار تصنيف المصروف');
    if (!Number.isFinite(amount) || amount <= 0) return setFormError('اكتب مبلغ أكبر من صفر');
    if (!form.date) return setFormError('اختار تاريخ المصروف');

    setBusy(true);
    try {
      const payload = { ...form, amount };
      if (modal.mode === 'edit') {
        await api.put(`/expenses/${modal.item.id}`, payload);
        toast.show('تم تحديث المصروف');
      } else {
        await api.post('/expenses', payload);
        toast.show('تم إضافة المصروف');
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
    if (!window.confirm(`تحذف مصروف ${item.category} بمبلغ ${money(item.amount)} ج.م؟`)) return;
    try {
      await api.delete(`/expenses/${item.id}`);
      toast.show('تم حذف المصروف');
      await load();
    } catch (err) {
      toast.show(errorMessage(err), 'error');
    }
  }

  const resetFilters = () => {
    setFilters({ category: '', from: '', to: '', q: '' });
    setPage(1);
  };

  return (
    <div className="stack">
      <section className="card toolbar">
        <div className="filters">
          <div className="filter-item">
            <label htmlFor="cat">التصنيف</label>
            <select
              id="cat"
              value={filters.category}
              onChange={(event) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, category: event.target.value }));
              }}
            >
              <option value="">كل التصنيفات</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-item">
            <label htmlFor="from">من تاريخ</label>
            <DateField
              id="from"
              value={filters.from}
              onChange={(event) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, from: event.target.value }));
              }}
            />
          </div>
          <div className="filter-item">
            <label htmlFor="to">إلى تاريخ</label>
            <DateField
              id="to"
              value={filters.to}
              onChange={(event) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, to: event.target.value }));
              }}
            />
          </div>
          <div className="filter-item grow">
            <label htmlFor="q">بحث</label>
            <div className="input-wrap">
              <Icon name="search" size={17} />
              <input
                id="q"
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
          <button type="button" className="btn btn-ghost" onClick={resetFilters}>
            <Icon name="filter" size={17} />
            تفريغ الفلتر
          </button>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Icon name="plus" size={18} />
            إضافة مصروف
          </button>
        </div>
      </section>

      <div className="mini-stats">
        <div className="mini-stat">
          <span>إجمالي المصروفات في الفلتر</span>
          <strong className="text-red">{currency(data.summary.total)}</strong>
        </div>
        <div className="mini-stat">
          <span>عدد العمليات</span>
          <strong>{money(data.total)}</strong>
        </div>
        <div className="mini-stat">
          <span>متوسط المصروف</span>
          <strong>{currency(average)}</strong>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>سجل المصروفات</h2>
            <p>اضغط على أي مصروف لتعديله أو حذفه</p>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>التصنيف</th>
                <th className="col-note">الملاحظة</th>
                <th className="num">المبلغ</th>
                <th className="actions-col">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="table-loading">
                    بنجيب البيانات...
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="table-empty">
                    مفيش مصروفات في الفترة دي
                  </td>
                </tr>
              ) : (
                data.items.map((item) => (
                  <tr key={item.id}>
                    <td className="muted">{fmtDate(item.date)}</td>
                    <td>
                      <span className={`chip ${CATEGORY_TONE[item.category] || 'cat-other'}`}>{item.category}</span>
                    </td>
                    <td className="muted col-note">{item.note || '—'}</td>
                    <td className="num strong">{money(item.amount)}</td>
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
        title={modal?.mode === 'edit' ? 'تعديل مصروف' : 'إضافة مصروف جديد'}
        subtitle="سجّل المصروف بالتصنيف والمبلغ والتاريخ"
        onClose={() => setModal(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              إلغاء
            </button>
            <button type="submit" form="expense-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'بنحفظ...' : 'حفظ المصروف'}
            </button>
          </>
        }
      >
        <form id="expense-form" onSubmit={save} className="form-stack">
          <div>
            <span className="field-label">التصنيف</span>
            <div className="chips">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`chip-btn ${form.category === category ? 'selected' : ''}`}
                  onClick={() => setForm((prev) => ({ ...prev, category }))}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div>
              <label className="field-label" htmlFor="amount">
                المبلغ (ج.م)
              </label>
              <input
                id="amount"
                type="number"
                min="1"
                step="0.01"
                placeholder="مثال: 12500"
                value={form.amount}
                onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
              />
            </div>
            <div>
              <label className="field-label" htmlFor="date">
                التاريخ
              </label>
              <DateField
                id="date"
                value={form.date}
                onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="note">
              ملاحظة (اختياري)
            </label>
            <textarea
              id="note"
              rows={3}
              maxLength={300}
              placeholder="مثال: علف نامي - 28 شيكارة"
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
