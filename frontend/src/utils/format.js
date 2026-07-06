export const formatDate = value => value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${String(value).slice(0, 10)}T00:00:00`)) : '—';
export const formatDateTime = value => value ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(value)) : '—';
export const initials = name => (name || 'User').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
export const titleCase = value => String(value || '').replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
export const statusTone = status => ({ Pending: 'warning', Accepted: 'info', Completed: 'success', Rejected: 'danger', Cancelled: 'neutral' }[status] || 'neutral');
