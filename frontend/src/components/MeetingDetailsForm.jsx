import { useEffect, useState } from 'react';
import { bookingApi, getErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { Button, Field, Modal } from './ui';

const modes = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Phone Call', 'In Person', 'Other'];
const linkModes = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Other'];

const emptyForm = {
  meetingMode: 'Google Meet', meetingLink: '', meetingLocation: '',
  mentorContact: '', mentorMessage: '', meetingNotes: ''
};

export default function MeetingDetailsForm({ booking, open, onClose, onSaved }) {
  const { notify } = useToast();
  const editing = booking?.status === 'Accepted';
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const meeting = booking?.meeting;
    setForm(meeting ? {
      meetingMode: meeting.mode || 'Google Meet',
      meetingLink: meeting.link || '',
      meetingLocation: meeting.location || '',
      mentorContact: meeting.mentor_contact || '',
      mentorMessage: meeting.mentor_message || '',
      meetingNotes: meeting.private_notes || ''
    } : emptyForm);
    setError('');
  }, [booking, open]);

  const update = (field, value) => setForm(current => ({ ...current, [field]: value }));
  const submit = async event => {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const response = editing
        ? await bookingApi.updateMeeting(booking.booking_id, form)
        : await bookingApi.confirm(booking.booking_id, form);
      notify(editing ? 'Meeting details updated.' : 'Mentorship session confirmed.');
      onSaved?.(response.data.booking);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally { setBusy(false); }
  };

  const needsLink = linkModes.includes(form.meetingMode);
  const needsLocation = form.meetingMode === 'In Person';
  return <Modal open={open} title={editing ? 'Edit meeting details' : 'Confirm mentorship session'} onClose={onClose}>
    <form className="form-stack" onSubmit={submit}>
      {error && <div className="alert alert--danger">{error}</div>}
      <Field label="Meeting mode"><select value={form.meetingMode} onChange={e => update('meetingMode', e.target.value)}>{modes.map(mode => <option key={mode}>{mode}</option>)}</select></Field>
      <Field label={`Meeting link${needsLink ? ' *' : ''}`} hint={needsLink ? 'Required for this meeting mode.' : 'Optional for this meeting mode.'}><input type="url" value={form.meetingLink} onChange={e => update('meetingLink', e.target.value)} placeholder="https://meet.example.com/session" required={needsLink} /></Field>
      <Field label={`Meeting location${needsLocation ? ' *' : ''}`} hint="Provide a complete venue or address for in-person sessions."><input value={form.meetingLocation} onChange={e => update('meetingLocation', e.target.value)} placeholder="Building, room, street address" required={needsLocation} maxLength="500" /></Field>
      <Field label="Mentor contact" hint="Email, phone number, LinkedIn URL, or website."><input value={form.mentorContact} onChange={e => update('mentorContact', e.target.value)} placeholder="mentor@example.com or +91 98765 43210" maxLength="500" /></Field>
      <Field label="Message to student" hint={`${form.mentorMessage.length}/500 characters`}><textarea rows="4" value={form.mentorMessage} onChange={e => update('mentorMessage', e.target.value)} placeholder="Preparation notes, agenda, or joining instructions." maxLength="500" /></Field>
      <Field label="Private mentor notes" hint="Visible only to you and platform administrators."><textarea rows="3" value={form.meetingNotes} onChange={e => update('meetingNotes', e.target.value)} placeholder="Internal preparation notes" maxLength="2000" /></Field>
      <div className="modal-inline-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Confirm session'}</Button></div>
    </form>
  </Modal>;
}
