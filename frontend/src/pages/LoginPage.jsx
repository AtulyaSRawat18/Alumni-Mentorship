import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Button, Field } from '../components/ui';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const { user, login } = useAuth(); const { notify } = useToast(); const navigate = useNavigate(); const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async e => { e.preventDefault(); setError(''); setBusy(true); try { await login(form); notify('Welcome back to NALUM.'); navigate(location.state?.from?.pathname || '/dashboard', { replace: true }); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); } };
  return <div className="auth-card"><p className="eyebrow">Welcome back</p><h2>Sign in to your account</h2><p className="muted">Continue your mentorship journey.</p>{error && <div className="alert alert--danger">{error}</div>}<form onSubmit={submit} className="form-stack"><Field label="Email address"><input type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@university.edu" required /></Field><Field label="Password"><input type="password" autoComplete="current-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" required /></Field><Button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button></form><p className="auth-switch">New to NALUM? <Link to="/register">Create an account</Link></p></div>;
}
