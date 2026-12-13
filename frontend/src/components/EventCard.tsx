import { CalendarClock, MapPin, Tag, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import {
  formatCurrency,
  formatDateTime,
  getCategoryBadgeClass,
  isEventPast,
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const soldOut = event.seatsAvailable <= 0;
  const started = isEventPast(event.dateTime);
  const disabled = soldOut || started;

  const buttonLabel = started ? 'Event Started' : soldOut ? 'Sold Out' : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-mist bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${getCategoryBadgeClass(
              event.category
            )}`}
          >
            {event.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-mist bg-canvas px-2 py-0.5 font-mono text-xs font-medium text-cool-grey">
            <Tag className="h-3 w-3" />
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold text-obsidian line-clamp-2">{event.name}</h3>

        <div className="mt-3 space-y-2 text-sm text-cool-grey">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-cool-grey" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 shrink-0 text-cool-grey" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-cool-grey" />
            <span
              className={
                soldOut
                  ? 'font-semibold text-ruby'
                  : 'font-semibold text-mint'
              }
            >
              {soldOut ? '0 seats left' : `${event.seatsAvailable} seats available`}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-mist pt-4">
        <div>
          <p className="text-xs text-cool-grey">Ticket Price</p>
          <p className="text-xl font-bold text-obsidian">{formatCurrency(event.ticketPrice)}</p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBookClick(event)}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
            soldOut && !started
              ? 'cursor-not-allowed border border-ruby/30 bg-ruby/10 text-ruby'
              : started
              ? 'cursor-not-allowed border border-mist bg-canvas text-cool-grey'
              : 'bg-brand text-white shadow-sm hover:bg-brand-hover'
          }`}
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
