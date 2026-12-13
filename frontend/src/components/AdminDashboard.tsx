import { FormEvent, useState } from 'react';
import { Pencil, Plus, PlusCircle, Trash2, X } from 'lucide-react';
import { EventItem, EventPayload } from '../types/api';
import { formatCurrency, formatDateTime, toDatetimeLocalValue } from '../utils/formatters';

interface AdminDashboardProps {
  events: EventItem[];
  onCreateEvent: (payload: EventPayload) => Promise<void>;
  onUpdateEvent: (eventId: number, payload: Partial<EventPayload>) => Promise<void>;
  onDeleteEvent: (eventId: number) => Promise<void>;
  onAddSeats: (eventId: number, seats: number) => Promise<void>;
}

const DEFAULT_FORM_STATE = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '50',
  seatsAvailable: '100',
};

export function AdminDashboard({
  events,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminDashboardProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM_STATE);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seatsModalEvent, setSeatsModalEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [seatsError, setSeatsError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingEvent(null);
    setForm(DEFAULT_FORM_STATE);
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDatetimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload: EventPayload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };

      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSeatsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!seatsModalEvent) return;
    setSeatsError(null);
    try {
      await onAddSeats(seatsModalEvent.id, Number(seatsToAdd));
      setSeatsModalEvent(null);
    } catch (err) {
      setSeatsError(err instanceof Error ? err.message : 'Failed to add seats');
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-obsidian">Admin Studio</h1>
          <p className="text-sm text-cool-grey">
            Create new events, update schedules and pricing, remove listings, and replenish seats.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Event</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-mist bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-mist text-left text-sm">
            <thead className="bg-canvas text-xs font-semibold uppercase tracking-wider text-cool-grey">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-cool-grey">
                    No events found. Click &ldquo;Add New Event&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-canvas/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-cool-grey">
                      {evt.eventCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-obsidian">{evt.name}</div>
                      <div className="text-xs text-cool-grey">{evt.venue}</div>
                    </td>
                    <td className="px-4 py-3.5 capitalize text-cool-grey">{evt.category}</td>
                    <td className="px-4 py-3.5 text-cool-grey">{formatDateTime(evt.dateTime)}</td>
                    <td className="px-4 py-3.5 font-medium text-obsidian">
                      {formatCurrency(evt.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`font-semibold ${
                          evt.seatsAvailable === 0 ? 'text-ruby' : 'text-mint'
                        }`}
                      >
                        {evt.seatsAvailable}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatsModalEvent(evt);
                            setSeatsToAdd('25');
                            setSeatsError(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-mint/30 bg-mint/10 px-2.5 py-1.5 text-xs font-semibold text-mint transition hover:bg-mint hover:text-white"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>Add Seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-mist bg-surface px-2.5 py-1.5 text-xs font-semibold text-obsidian transition hover:bg-canvas"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(evt.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-ruby/30 bg-ruby/10 px-2.5 py-1.5 text-xs font-semibold text-ruby transition hover:bg-ruby hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-mist bg-surface p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="admin-event-modal-title" className="text-xl font-bold text-obsidian">
                {editingEvent ? 'Update Event' : 'Create New Event'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1.5 text-cool-grey hover:bg-canvas hover:text-obsidian"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-ruby/30 bg-ruby/10 px-3.5 py-2.5 text-sm text-ruby"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveEvent} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="evt-code" className="block text-sm font-medium text-obsidian">
                    Event Code
                  </label>
                  <input
                    id="evt-code"
                    type="text"
                    required
                    value={form.eventCode}
                    onChange={(e) => setForm((f) => ({ ...f, eventCode: e.target.value }))}
                    placeholder="CON-2026-10"
                    className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label htmlFor="evt-cat" className="block text-sm font-medium text-obsidian">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                  >
                    <option value="concert">Concert</option>
                    <option value="conference">Conference</option>
                    <option value="sports">Sports</option>
                    <option value="theatre">Theatre</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="evt-name" className="block text-sm font-medium text-obsidian">
                  Event Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Indie Music Festival"
                  className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                />
              </div>

              <div>
                <label htmlFor="evt-venue" className="block text-sm font-medium text-obsidian">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))}
                  placeholder="City Amphitheater"
                  className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label htmlFor="evt-price" className="block text-sm font-medium text-obsidian">
                    Price ($)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ticketPrice}
                    onChange={(e) => setForm((f) => ({ ...f, ticketPrice: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-seats" className="block text-sm font-medium text-obsidian">
                    Seats
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.seatsAvailable}
                    onChange={(e) => setForm((f) => ({ ...f, seatsAvailable: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label htmlFor="evt-date" className="block text-sm font-medium text-obsidian">
                    Date &amp; Time
                  </label>
                  <input
                    id="evt-date"
                    type="datetime-local"
                    required
                    value={form.dateTime}
                    onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-mist bg-surface px-4 py-2 text-sm font-medium text-obsidian hover:bg-canvas"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {seatsModalEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-mist bg-surface p-6 shadow-xl">
            <h2 id="add-seats-modal-title" className="text-lg font-bold text-obsidian">
              Add Seats — {seatsModalEvent.name}
            </h2>
            <p className="mt-1 text-sm text-cool-grey">
              Current seats available: {seatsModalEvent.seatsAvailable}
            </p>

            {seatsError && (
              <div className="mt-3 rounded-lg border border-ruby/30 bg-ruby/10 px-3 py-2 text-sm text-ruby">
                {seatsError}
              </div>
            )}

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="seats-add-input" className="block text-sm font-medium text-obsidian">
                  Seats to Add
                </label>
                <input
                  id="seats-add-input"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSeatsModalEvent(null)}
                  className="rounded-xl border border-mist bg-surface px-4 py-2 text-sm font-medium text-obsidian hover:bg-canvas"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-mint px-4 py-2 text-sm font-semibold text-white hover:bg-mint-hover"
                >
                  Add Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
