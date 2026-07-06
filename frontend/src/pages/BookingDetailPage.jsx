import { Link, useParams } from 'react-router-dom';
import { bookingApi, getErrorMessage } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Avatar, Card, ErrorState, LoadingScreen, StatusBadge } from '../components/ui';
import { MeetingInfo } from '../components/content';
import { formatDate, formatDateTime } from '../utils/format';

export default function BookingDetailPage() {
  const { id } = useParams(); const { data: booking, loading, error, reload } = useAsync(async () => (await bookingApi.get(id)).data.booking, [id]);
  if (loading) return <LoadingScreen compact />; if (error) return <ErrorState message={getErrorMessage(error)} retry={reload} />;
  const steps = ['Pending', 'Accepted', 'Completed']; const current = steps.indexOf(booking.status);
  return <div className="page page--narrow fade-in"><Link to="/bookings" className="back-link">← Back to bookings</Link><Card className="booking-detail"><header><div><p className="eyebrow">Booking #{booking.booking_id}</p><h1>{booking.topic}</h1></div><StatusBadge status={booking.status} /></header><div className="people-row"><div className="person"><Avatar name={booking.student.full_name} /><div><span>Student</span><strong>{booking.student.full_name}</strong><small>{booking.student.email}</small></div></div><span className="connection-line">→</span><div className="person"><Avatar name={booking.mentor.full_name} /><div><span>Mentor</span><strong>{booking.mentor.full_name}</strong><small>{booking.mentor.headline || booking.mentor.company}</small></div></div></div>{current >= 0 && <div className="status-timeline">{steps.map((step, index) => <div className={index <= current ? 'done' : ''} key={step}><span>{index < current ? '✓' : index + 1}</span><strong>{step}</strong></div>)}</div>}<div className="detail-list"><div><span>Date</span><strong>{formatDate(booking.preferred_date)}</strong></div><div><span>Time</span><strong>{booking.preferred_time}</strong></div><div><span>Duration</span><strong>{booking.duration_minutes} minutes</strong></div><div><span>Mode</span><strong>{booking.session_mode}</strong></div><div><span>Requested</span><strong>{formatDateTime(booking.created_at)}</strong></div></div>{booking.meeting && <MeetingInfo booking={booking} />}{booking.meeting?.private_notes && <div className="private-notes"><span>Private mentor notes</span><p>{booking.meeting.private_notes}</p></div>}<div className="message-box"><span>Student message</span><p>{booking.message}</p></div></Card></div>;
}
