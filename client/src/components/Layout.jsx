import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icon, { BrandMark } from './Icons.jsx';
import { useAuth } from '../auth.jsx';

const NAV = [
  { to: '/', label: 'لوحة التحكم', icon: 'dashboard', end: true },
  { to: '/expenses', label: 'المصروفات', icon: 'expenses' },
  { to: '/revenues', label: 'الإيرادات', icon: 'revenues' },
  { to: '/reports', label: 'التقارير', icon: 'reports' },
];

const TITLES = {
  '/': { title: 'لوحة التحكم', subtitle: 'ملخص دخل ومصروفات المزرعة' },
  '/expenses': { title: 'المصروفات', subtitle: 'سجّل مصروفات المزرعة بالتصنيف والتاريخ' },
  '/revenues': { title: 'الإيرادات', subtitle: 'سجّل مبيعات المزرعة أول بأول' },
  '/reports': { title: 'التقارير', subtitle: 'تقرير مفصل عن أي فترة مع تصدير Excel و PDF' },
};

export default function Layout({ path, children, actions }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const meta = TITLES[path] || TITLES['/'];

  const today = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <BrandMark size={44} />
          <div>
            <strong>مزرعتي</strong>
            <span>إدارة دخل ومصروفات</span>
          </div>
        </div>

        <nav className="nav">
          <span className="nav-label">القائمة</span>
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-card">
          <Icon name="leaf" size={22} />
          <div>
            <strong>دورة إنتاج مربحة</strong>
            <p>سجّل كل مصروف وإيراد عشان تعرف صافي ربح كل دورة بدقة.</p>
          </div>
        </div>

        <div className="sidebar-user">
          <span className="avatar">{(user?.name || '؟').trim().charAt(0)}</span>
          <div className="sidebar-user-info">
            <strong>{user?.name}</strong>
            <span>{user?.email}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="تسجيل الخروج"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      {open ? <button type="button" className="drawer-backdrop" aria-label="إغلاق القائمة" onClick={() => setOpen(false)} /> : null}

      <main className="main">
        <header className="topbar">
          <div className="topbar-title">
            <button type="button" className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="القائمة">
              <Icon name="menu" size={20} />
            </button>
            <div>
              <h1>{meta.title}</h1>
              <p>{meta.subtitle}</p>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="date-chip">
              <Icon name="calendar" size={16} />
              {today}
            </span>
            {actions}
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
