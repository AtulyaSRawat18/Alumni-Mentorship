import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Avatar } from '../components/ui';

const nav = [
  { to: '/dashboard', label: 'Overview', icon: '▦' },
  { to: '/mentors', label: 'Find mentors', icon: '◎', student: true },
  { to: '/bookings', label: 'Bookings', icon: '▣' },
  { to: '/forum', label: 'Discussions', icon: '◫' },
  { to: '/profile', label: 'My profile', icon: '○' }
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const doLogout = async () => { await logout(); notify('You have been signed out.'); navigate('/login'); };
  return <div className="app-shell">
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
      <div className="brand"><span className="brand__mark">N</span><div><strong>NALUM</strong><small>Mentorship network</small></div></div>
      <nav>{nav.filter(item => !item.student || user.role === 'Student').map(item => <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)}><span>{item.icon}</span>{item.label}</NavLink>)}</nav>
      <div className="sidebar__support"><span>✦</span><strong>Grow with guidance</strong><p>Connect, learn and move your career forward.</p></div>
      <button className="sidebar__profile" onClick={() => navigate('/profile')}><Avatar name={user.full_name} /><span><strong>{user.full_name}</strong><small>{user.role}</small></span></button>
    </aside>
    {open && <button className="sidebar-overlay" aria-label="Close menu" onClick={() => setOpen(false)} />}
    <div className="app-main">
      <header className="topbar"><button className="menu-button" onClick={() => setOpen(true)} aria-label="Open menu">☰</button><div className="topbar__context"><span className="online-dot" /> Campus network</div><div className="topbar__actions"><button className="icon-button" aria-label="Notifications">♢</button><button className="topbar__user" onClick={() => navigate('/profile')}><Avatar name={user.full_name} size="sm" /><span>{user.full_name.split(' ')[0]}</span></button><button className="text-button" onClick={doLogout}>Sign out</button></div></header>
      <main className="content"><Outlet /></main>
      <footer className="footer"><span>© {new Date().getFullYear()} NALUM</span><span>Built for meaningful mentorship.</span></footer>
    </div>
  </div>;
}
