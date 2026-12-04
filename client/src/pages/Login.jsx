import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { errorMessage } from '../api.js';
import Icon, { BrandMark } from '../components/Icons.jsx';

const DEMO = { email: 'demo@farm.com', password: 'demo1234' };

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'مش قادر أسجل الدخول، جرب تاني'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login-form-side">
        <div className="login-form-wrap">
          <div className="login-brand">
            <BrandMark size={46} />
            <div>
              <strong>مزرعتي</strong>
              <span>إدارة دخل ومصروفات مزرعة الدواجن</span>
            </div>
          </div>

          <h1>تسجيل الدخول</h1>
          <p className="login-sub">ادخل على حسابك لمتابعة أرقام المزرعة</p>

          <form onSubmit={submit} className="login-form">
            <label className="field-label" htmlFor="email">
              البريد الإلكتروني
            </label>
            <div className="input-wrap">
              <Icon name="mail" size={18} />
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="name@farm.com"
                value={form.email}
                onChange={update('email')}
                required
              />
            </div>

            <label className="field-label" htmlFor="password">
              كلمة السر
            </label>
            <div className="input-wrap">
              <Icon name="lock" size={18} />
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.password}
                onChange={update('password')}
                required
              />
            </div>

            {error ? (
              <div className="form-error">
                <Icon name="alert" size={16} />
                {error}
              </div>
            ) : null}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'بنسجل الدخول...' : 'دخول'}
            </button>
          </form>

          <div className="demo-box">
            <div>
              <strong>حساب تجريبي</strong>
              <span dir="ltr">{DEMO.email} / {DEMO.password}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(DEMO)}>
              استخدام الحساب التجريبي
            </button>
          </div>
        </div>
      </div>

      <aside className="login-hero">
        <div className="login-hero-inner">
          <span className="pill">نظام إدارة مزرعة الدواجن</span>
          <h2>كل أرقام مزرعتك في شاشة واحدة</h2>
          <p>سجّل مصروفات العلف والأدوية والعمالة، وتابع الإيرادات وصافي الربح شهريًا، وصدّر تقارير جاهزة في ثواني.</p>

          <ul className="hero-list">
            <li>
              <span className="hero-ico"><Icon name="expenses" size={18} /></span>
              مصروفات بتصنيفات وتاريخ وملاحظات
            </li>
            <li>
              <span className="hero-ico"><Icon name="trendUp" size={18} /></span>
              مقارنة شهرية بين الدخل والمصروف
            </li>
            <li>
              <span className="hero-ico"><Icon name="reports" size={18} /></span>
              تقارير فترة مع تصدير Excel و PDF
            </li>
          </ul>

          <div className="hero-card">
            <span className="hero-card-label">جاهز للعرض</span>
            <strong>بيانات 9 شهور</strong>
            <small>دخل ومصروفات مزرعة حقيقية من أبريل حتى ديسمبر 2026</small>
          </div>
        </div>
      </aside>
    </div>
  );
}
