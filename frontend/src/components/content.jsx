import { Link } from 'react-router-dom';
import { Avatar, Badge, Button, Card, StatusBadge } from './ui';
import { formatDate, formatDateTime } from '../utils/format';

export function MentorCard({ mentor }) { return <Card className="mentor-card"><div className="mentor-card__head"><Avatar name={mentor.full_name} src={mentor.profile_photo_url} size="lg" /><div><h3>{mentor.full_name}</h3><p>{mentor.headline || mentor.current_role || 'Alumni mentor'}</p><small>{[mentor.company, mentor.industry].filter(Boolean).join(' · ') || 'NALUM community'}</small></div></div>{mentor.mentorship_topics && <p className="clamp">{mentor.mentorship_topics}</p>}<div className="tag-row">{(mentor.skills || []).slice(0, 4).map(skill => <Badge key={skill}>{skill}</Badge>)}</div><div className="mentor-card__footer"><span className={mentor.accepting_bookings ? 'availability' : 'muted'}>{mentor.accepting_bookings ? '● Accepting bookings' : 'Not accepting bookings'}</span><Link to={`/mentors/${mentor.id}`}><Button variant="secondary">View profile</Button></Link></div></Card>; }

function contactHref(contact) {
  if (!contact) return null;
  if (/^https?:\/\//i.test(contact)) return contact;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return `mailto:${contact}`;
  return `tel:${contact.replace(/[^+\d]/g, '')}`;
}

export function MeetingInfo({ booking, compact = false }) {
  const meeting = booking.meeting;
  if (!meeting) return null;
  const mapsUrl = meeting.location ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(meeting.location)}` : null;
  return <div className={`meeting-info${compact ? ' meeting-info--compact' : ''}`}>
    <div className="meeting-info__heading"><strong>Meeting information</strong><small>Updated {formatDateTime(meeting.last_updated)}</small></div>
    <div className="meeting-info__grid">
      <div><span>◉ Mode</span><strong>{meeting.mode}</strong></div>
      {meeting.location && <div><span>⌖ Venue</span><strong>{meeting.location}</strong></div>}
      {meeting.mentor_contact && <div><span>✉ Contact</span><a href={contactHref(meeting.mentor_contact)} target="_blank" rel="noreferrer">{meeting.mentor_contact}</a></div>}
    </div>
    {meeting.mentor_message && <p className="meeting-info__message">“{meeting.mentor_message}”</p>}
    <div className="meeting-info__actions">
      {meeting.link && <a className="button button--primary" href={meeting.link} target="_blank" rel="noreferrer">Join meeting ↗</a>}
      {mapsUrl && <a className="button button--secondary" href={mapsUrl} target="_blank" rel="noreferrer">Open maps ↗</a>}
    </div>
  </div>;
}

export function BookingCard({ booking, actions }) { const person = booking.mentor || booking.student; return <Card className="booking-card"><div className="booking-card__top"><div className="person"><Avatar name={person?.full_name} size="sm" /><div><h3>{booking.topic}</h3><p>with {person?.full_name}</p></div></div><StatusBadge status={booking.status} /></div><div className="booking-meta"><span>▣ {formatDate(booking.preferred_date)}</span><span>◷ {booking.preferred_time}</span><span>{booking.duration_minutes} min</span><span>{booking.session_mode}</span></div>{booking.meeting && <MeetingInfo booking={booking} compact />}{actions && <div className="card-actions">{actions}</div>}<Link className="card-link" to={`/bookings/${booking.booking_id}`}>View full details →</Link></Card>; }

export function PostCard({ post }) { return <Link to={`/forum/${post.post_id}`} className="post-card"><Card><div className="post-card__meta"><Badge tone="info">{post.category}</Badge><span>{formatDateTime(post.created_at)}</span></div><h3>{post.title}</h3><p className="clamp">{post.body}</p><div className="post-card__footer"><span className="person"><Avatar name={post.author?.full_name} size="xs" />{post.author?.full_name}</span><span>◫ {post.comment_count || 0} replies</span></div></Card></Link>; }

export function Section({ title, subtitle, action, children }) { return <section className="section"><header className="section__header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</header>{children}</section>; }
