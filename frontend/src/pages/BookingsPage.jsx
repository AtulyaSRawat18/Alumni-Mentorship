import { useState } from 'react';
import { bookingApi, getErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useAsync } from '../hooks/useAsync';
import { BookingCard } from '../components/content';
import MeetingDetailsForm from '../components/MeetingDetailsForm';
import { Button, ConfirmModal, EmptyState, ErrorState, LoadingScreen, PageHeader } from '../components/ui';

const tabs = ['Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'];
export default function BookingsPage() {
  const { user } = useAuth(); const { notify } = useToast(); const [tab, setTab] = useState('Pending'); const [confirm, setConfirm] = useState(null); const [meetingBooking, setMeetingBooking] = useState(null); const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useAsync(async () => (await (user.role === 'Student' ? bookingApi.student() : bookingApi.mentor())).data.bookings, [user.role]);
  const act = async () => { setBusy(true); try { if (confirm.action === 'cancel') await bookingApi.cancel(confirm.id); else if (confirm.action === 'Completed') await bookingApi.complete(confirm.id); else await bookingApi.setStatus(confirm.id, confirm.action); notify(`Booking ${confirm.action.toLowerCase()} successfully.`); setConfirm(null); await reload(); } catch (err) { notify(getErrorMessage(err), 'error'); } finally { setBusy(false); } };
  if (loading) return <LoadingScreen compact />; if (error) return <ErrorState message={getErrorMessage(error)} retry={reload} />;
  const items = data[tab] || [];
  const actions = booking => user.role === 'Student' && booking.status === 'Pending' ? <Button variant="danger-ghost" onClick={() => setConfirm({ id: booking.booking_id, action: 'cancel' })}>Cancel request</Button> : user.role === 'Mentor' && booking.status === 'Pending' ? <><Button variant="secondary" onClick={() => setConfirm({ id: booking.booking_id, action: 'Rejected' })}>Decline</Button><Button onClick={() => setMeetingBooking(booking)}>Confirm session</Button></> : user.role === 'Mentor' && booking.status === 'Accepted' ? <><Button variant="secondary" onClick={() => setMeetingBooking(booking)}>Edit meeting</Button><Button disabled={!booking.can_complete} title={!booking.can_complete ? 'Available after the scheduled session ends.' : ''} onClick={() => setConfirm({ id: booking.booking_id, action: 'Completed' })}>Mark completed</Button>{!booking.can_complete && <small className="completion-hint">Available after the session ends.</small>}</> : null;
  return <div className="page fade-in"><PageHeader eyebrow="Mentorship sessions" title={user.role === 'Student' ? 'Your bookings' : 'Booking management'} description={user.role === 'Student' ? 'Track every mentorship request and conversation.' : 'Review requests and keep each session moving forward.'} />
    <div className="tabs" role="tablist">{tabs.map(item => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item}<span>{data[item]?.length || 0}</span></button>)}</div>
    <div className="booking-grid">{items.map(booking => <BookingCard key={booking.booking_id} booking={booking} actions={actions(booking)} />)}</div>{!items.length && <EmptyState title={`No ${tab.toLowerCase()} bookings`} description="Bookings in this stage will appear here." />}
    <ConfirmModal open={!!confirm} title={`${confirm?.action === 'cancel' ? 'Cancel' : confirm?.action} booking?`} message={confirm?.action === 'cancel' ? 'This request cannot be restored after cancellation.' : `This will move the booking to ${confirm?.action}.`} confirmLabel={confirm?.action === 'cancel' ? 'Cancel booking' : 'Confirm'} danger={confirm?.action === 'cancel' || confirm?.action === 'Rejected'} busy={busy} onClose={() => setConfirm(null)} onConfirm={act} />
    <MeetingDetailsForm booking={meetingBooking} open={!!meetingBooking} onClose={() => setMeetingBooking(null)} onSaved={reload} />
  </div>;
}
