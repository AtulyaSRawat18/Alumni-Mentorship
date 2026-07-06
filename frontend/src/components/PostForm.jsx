import { useEffect, useState } from 'react';
import { forumApi, getErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { Button, Field, Modal } from './ui';

export const categories = ['Career Guidance','Internships','Higher Studies','Open Source','Competitive Programming','Cybersecurity','AI / ML','Web Development','General Discussion','Placements'];
export default function PostForm({ open, onClose, post, onSaved }) {
  const { notify } = useToast(); const [form, setForm] = useState({ title: '', body: '', category: 'General Discussion' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setForm(post ? { title: post.title, body: post.body, category: post.category } : { title: '', body: '', category: 'General Discussion' }); }, [open, post]);
  const submit = async e => { e.preventDefault(); setBusy(true); setError(''); try { if (post) await forumApi.updatePost(post.post_id, form); else await forumApi.createPost(form); notify(post ? 'Discussion updated.' : 'Discussion published.'); onSaved(); onClose(); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); } };
  return <Modal open={open} title={post ? 'Edit discussion' : 'Start a discussion'} onClose={onClose}><form className="form-stack" onSubmit={submit}>{error && <div className="alert alert--danger">{error}</div>}<Field label="Title"><input maxLength="200" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Ask a focused, useful question" required /></Field><Field label="Category"><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field><Field label="Discussion"><textarea rows="7" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} placeholder="Share context, what you have tried, and what you would like to learn." required /></Field><div className="modal-inline-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Publishing…' : post ? 'Save changes' : 'Publish discussion'}</Button></div></form></Modal>;
}
