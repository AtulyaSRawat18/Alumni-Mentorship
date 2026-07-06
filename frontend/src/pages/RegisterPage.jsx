import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Button, Field } from '../components/ui';
import { getErrorMessage } from '../services/api';

export default function RegisterPage() {
  const { user, register, login } = useAuth(); const { notify } = useToast(); const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'Student' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async e => { e.preventDefault(); setError(''); if (form.password.length < 8) return setError('Password must be at least 8 characters.'); setBusy(true); try { await register(form); await login({ email: form.email, password: form.password }); notify('Your NALUM account is ready.'); navigate('/dashboard'); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); } };
  return <div className="auth-card"><p className="eyebrow">Join the community</p><h2>Create your account</h2><p className="muted">Connect with people who can help you grow.</p>{error && <div className="alert alert--danger">{error}</div>}<form onSubmit={submit} className="form-stack"><Field label="Full name"><input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} placeholder="Your full name" required /></Field><Field label="Email address"><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@university.edu" required /></Field><Field label="I am joining as"><select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>Student</option><option>Mentor</option></select></Field><Field label="Password" hint="Use at least 8 characters."><input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required /></Field><Button type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button></form><p className="auth-switch">Already a member? <Link to="/login">Sign in</Link></p></div>;
}
