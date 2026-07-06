import { useEffect } from 'react';
import { initials, statusTone } from '../utils/format';

export function Avatar({ name, src, size = 'md' }) { return src ? <img className={`avatar avatar--${size}`} src={src} alt={`${name} profile`} /> : <span className={`avatar avatar--${size}`} aria-label={name}>{initials(name)}</span>; }
export function Badge({ children, tone = 'neutral' }) { return <span className={`badge badge--${tone}`}>{children}</span>; }
export function StatusBadge({ status }) { return <Badge tone={statusTone(status)}>{status}</Badge>; }
export function Button({ children, variant = 'primary', className = '', ...props }) { return <button className={`button button--${variant} ${className}`} {...props}>{children}</button>; }
export function Card({ children, className = '', ...props }) { return <section className={`card ${className}`} {...props}>{children}</section>; }
export function PageHeader({ eyebrow, title, description, actions }) { return <header className="page-header"><div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{actions && <div className="page-header__actions">{actions}</div>}</header>; }
export function EmptyState({ title = 'Nothing here yet', description, action }) { return <div className="empty-state"><span className="empty-state__icon">◇</span><h3>{title}</h3>{description && <p>{description}</p>}{action}</div>; }
export function LoadingScreen({ compact = false }) { return <div className={compact ? 'loading loading--compact' : 'loading'}><span className="spinner" /><p>Loading your workspace…</p></div>; }
export function ErrorState({ message = 'We could not load this content.', retry }) { return <EmptyState title="Something went wrong" description={message} action={retry && <Button onClick={retry}>Try again</Button>} />; }
export function SearchBar({ value, onChange, placeholder = 'Search…' }) { return <label className="search"><span>⌕</span><input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>; }
export function Field({ label, error, hint, children }) { return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}{error && <small className="field__error">{error}</small>}</label>; }
export function Pagination({ page, totalPages, onChange }) { if (totalPages <= 1) return null; return <nav className="pagination" aria-label="Pagination"><Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button><span>Page <strong>{page}</strong> of {totalPages}</span><Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</Button></nav>; }
export function Modal({ open, title, children, onClose, actions }) {
  useEffect(() => { if (!open) return; const handler = e => e.key === 'Escape' && onClose(); document.addEventListener('keydown', handler); return () => document.removeEventListener('keydown', handler); }, [open, onClose]);
  if (!open) return null;
  return <div className="modal-backdrop" onMouseDown={onClose}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" onMouseDown={e => e.stopPropagation()}><header><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close">×</button></header><div className="modal__body">{children}</div>{actions && <footer>{actions}</footer>}</div></div>;
}
export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger = false, onConfirm, onClose, busy }) { return <Modal open={open} title={title} onClose={onClose} actions={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</Button></>}><p>{message}</p></Modal>; }
export function StatCard({ label, value, note, icon }) { return <Card className="stat-card"><span className="stat-card__icon">{icon}</span><div><p>{label}</p><strong>{value ?? 0}</strong>{note && <small>{note}</small>}</div></Card>; }
