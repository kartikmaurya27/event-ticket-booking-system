import { useState } from 'react';
import { CalendarClock, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { BookingItem } from '../types/api';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/formatters';

interface MyBookingsPageProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: number) => Promise<void>;
}

export function MyBookingsPage({ bookings, loading, onCancelBooking }: MyBookingsPageProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const handleCancel = async (bookingId: number) => {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-obsidian">My Bookings</h1>
          <p className="text-sm text-cool-grey">
            Review your ticket reservations or cancel eligible bookings before an event begins.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-mint/30 bg-mint/10 px-4 py-2 text-sm">
            <span className="font-bold text-mint">{confirmedCount}</span>{' '}
            <span className="font-medium text-mint">Confirmed</span>
          </div>
          <div className="rounded-xl border border-mist bg-surface px-4 py-2 text-sm">
            <span className="font-bold text-obsidian">{cancelledCount}</span>{' '}
            <span className="text-cool-grey">Cancelled</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-mist bg-surface p-12 text-center text-sm text-cool-grey">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-mist bg-surface p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-cool-grey/50" />
          <h3 className="mt-3 text-base font-semibold text-obsidian">No bookings yet</h3>
          <p className="mt-1 text-sm text-cool-grey">
            Head over to Upcoming Events to reserve your first tickets.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' && !isEventPast(booking.eventDateTime);

            return (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-mist bg-surface p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-mist bg-canvas px-2 py-0.5 font-mono text-xs font-medium text-cool-grey">
                      {booking.eventCode}
                    </span>
                    {booking.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-mint/25 bg-mint/10 px-2.5 py-0.5 text-xs font-semibold text-mint">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-ruby/25 bg-ruby/10 px-2.5 py-0.5 text-xs font-semibold text-ruby">
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                    <span className="text-xs text-cool-grey">
                      Booked {formatDateTime(booking.bookedAt)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-obsidian">{booking.eventName}</h3>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-cool-grey">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-cool-grey" />
                      {booking.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-4 w-4 text-cool-grey" />
                      {formatDateTime(booking.eventDateTime)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-mist pt-3 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-cool-grey">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-bold text-obsidian">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-ruby/30 bg-ruby/10 px-4 py-2 text-sm font-semibold text-ruby transition hover:bg-ruby hover:text-white disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
