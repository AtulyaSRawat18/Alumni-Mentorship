import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { bookingApi, dashboardApi, getErrorMessage } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { BookingCard, MentorCard, PostCard, Section } from '../components/content';
import MeetingDetailsForm from '../components/MeetingDetailsForm';
import { Button, EmptyState, ErrorState, LoadingScreen, PageHeader, StatCard } from '../components/ui';

export default function DashboardPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [meetingBooking, setMeetingBooking] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const { data, loading, error, reload } = useAsync(async () => (await (user.role === 'Student' ? dashboardApi.student() : dashboardApi.mentor())).data.dashboard, [user.role]);
  if (loading) return <LoadingScreen compact />;
  if (error) return <ErrorState message={getErrorMessage(error)} retry={reload} />;
  const stats = data.statistics || {}; const student = user.role === 'Student';
  const complete = async booking => { setBusyId(booking.booking_id); try { await bookingApi.complete(booking.booking_id); notify('Mentorship session completed.'); await reload(); } catch (err) { notify(getErrorMessage(err), 'error'); } finally { setBusyId(null); } };
  const bookingActions = booking => student ? null : booking.status === 'Pending'
    ? <Button onClick={() => setMeetingBooking(booking)}>Confirm session</Button>
    : booking.status === 'Accepted' ? <><Button variant="secondary" onClick={() => setMeetingBooking(booking)}>Edit meeting</Button><Button disabled={!booking.can_complete || busyId === booking.booking_id} onClick={() => complete(booking)}>{busyId === booking.booking_id ? 'Completing…' : 'Mark completed'}</Button>{!booking.can_complete && <small className="completion-hint">Available after the session ends.</small>}</> : null;
  return <div className="page fade-in"><PageHeader eyebrow={`${student ? 'Student' : 'Mentor'} workspace`} title={`Good to see you, ${user.full_name.split(' ')[0]}.`} description={student ? 'Your next step, recent progress, and mentor community—all in one place.' : 'Here’s what needs your attention across mentorship and the community.'} actions={<Link to={student ? '/mentors' : '/bookings'}><Button>{student ? 'Find a mentor' : 'Manage requests'}</Button></Link>} />
    <div className="stats-grid">{student ? <><StatCard icon="▣" label="Total bookings" value={stats.total_bookings} /><StatCard icon="✓" label="Completed sessions" value={stats.completed_sessions} /><StatCard icon="◷" label="Pending requests" value={stats.pending_requests} /><StatCard icon="◫" label="Forum contributions" value={(stats.forum_posts_created || 0) + (stats.forum_comments_created || 0)} /></> : <><StatCard icon="◎" label="Students mentored" value={stats.total_students_mentored} /><StatCard icon="◷" label="Pending requests" value={stats.pending_requests} /><StatCard icon="▣" label="Accepted sessions" value={stats.accepted_bookings} /><StatCard icon="✓" label="Completed sessions" value={stats.completed_sessions} /></>}</div>
    <div className="dashboard-grid"><div><Section title={student ? 'Upcoming sessions' : 'Accepted sessions'} subtitle="Your nearest confirmed conversations" action={<Link to="/bookings">View all</Link>}><div className="stack">{(student ? data.bookings.upcoming_accepted : data.bookings.accepted_upcoming).slice(0, 3).map(item => <BookingCard key={item.booking_id} booking={item} actions={bookingActions(item)} />)}{!(student ? data.bookings.upcoming_accepted : data.bookings.accepted_upcoming).length && <EmptyState title="No sessions scheduled" description="Confirmed sessions will appear here." />}</div></Section><Section title="Pending requests" subtitle={student ? 'Waiting for a mentor response' : 'Students waiting for your response'}><div className="stack">{data.bookings.pending_requests.slice(0, 3).map(item => <BookingCard key={item.booking_id} booking={item} actions={bookingActions(item)} />)}{!data.bookings.pending_requests.length && <EmptyState title="You’re all caught up" />}</div></Section><Section title="Completed sessions" subtitle="Meeting history and coordination details"><div className="stack">{data.bookings.completed_sessions.slice(0, 3).map(item => <BookingCard key={item.booking_id} booking={item} />)}{!data.bookings.completed_sessions.length && <EmptyState title="No completed sessions yet" />}</div></Section></div>
      <aside><Section title={student ? 'Recommended mentors' : 'Recent discussions'}>{student ? <div className="stack compact-cards">{data.recommended_mentors.map(mentor => <MentorCard key={mentor.id} mentor={mentor} />)}{!data.recommended_mentors.length && <EmptyState title="No recommendations yet" />}</div> : <div className="stack">{data.forum.recent_posts.map(post => <PostCard key={post.post_id} post={post} />)}</div>}</Section><Section title="Forum activity" action={<Link to="/forum">Open forum</Link>}><div className="activity-note"><strong>{student ? data.forum.my_posts.length : stats.forum_posts}</strong><span>{student ? 'recent posts from you' : 'posts shared by you'}</span></div></Section></aside></div>
    <MeetingDetailsForm booking={meetingBooking} open={!!meetingBooking} onClose={() => setMeetingBooking(null)} onSaved={reload} />
  </div>;
}
