import { FormEvent, useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/formatters';

interface BookTicketsModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => Promise<void>;
}

export function BookTicketsModal({ event, onClose, onConfirm }: BookTicketsModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = event.ticketPrice * tickets;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(event.id, tickets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete booking');
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-mist bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
              <Ticket className="h-3.5 w-3.5" />
              Confirm Reservation
            </span>
            <h3 id="book-modal-title" className="mt-1 text-xl font-bold text-obsidian">
              {event.name}
            </h3>
            <p className="mt-0.5 text-sm text-cool-grey">
              {event.venue} · {formatDateTime(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-cool-grey hover:bg-canvas hover:text-obsidian"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-ruby/30 bg-ruby/10 px-3.5 py-2.5 text-sm text-ruby"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="ticket-qty" className="font-medium text-obsidian">
                Number of Tickets
              </label>
              <span className="font-medium text-mint">{event.seatsAvailable} available</span>
            </div>

            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-mist bg-surface text-obsidian hover:bg-canvas"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                max={event.seatsAvailable}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    setTickets(Math.max(1, Math.min(event.seatsAvailable, val)));
                  }
                }}
                className="w-full rounded-xl border border-mist bg-surface py-2 text-center text-base font-semibold text-obsidian outline-none focus:border-brand"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                onClick={() => setTickets((prev) => Math.min(event.seatsAvailable, prev + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-mist bg-surface text-obsidian hover:bg-canvas"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-mist bg-canvas p-4">
            <div className="flex items-center justify-between text-sm text-cool-grey">
              <span>
                {tickets} × {formatCurrency(event.ticketPrice)}
              </span>
              <span className="font-medium text-obsidian">{formatCurrency(total)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-mist pt-2">
              <span className="text-sm font-semibold text-obsidian">Total Amount</span>
              <span
                data-testid="booking-total"
                className="text-lg font-bold text-brand"
              >
                {formatCurrency(total)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-mist bg-surface px-4 py-2.5 text-sm font-medium text-obsidian hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
