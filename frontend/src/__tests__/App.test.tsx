import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const pastIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('EventBook Frontend SPA', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders login and registration forms and authenticates a user', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/auth/login')) {
        return mockJsonResponse({
          token: 'fake-jwt',
          user: {
            id: 1,
            name: 'Alex Rivera',
            email: 'user@eventbook.com',
            role: 'user',
            createdAt: new Date().toISOString(),
          },
        });
      }
      if (url.includes('/api/events')) {
        return mockJsonResponse({ events: [] });
      }
      if (url.includes('/api/bookings/me')) {
        return mockJsonResponse({ bookings: [] });
      }
      return mockJsonResponse({});
    });

    render(<App />);

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();

    // Switch to Create Account tab
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

    // Switch back via quick demo user button and submit login
    await user.click(screen.getByRole('button', { name: /standard user/i }));
    const signInButtons = screen.getAllByRole('button', { name: /^sign in$/i });
    await user.click(signInButtons[signInButtons.length - 1]);

    await waitFor(() => {
      expect(screen.getByText(/discover upcoming live events/i)).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /admin studio/i })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('disables Book button for sold-out and started events and computes live total in modal', async () => {
    const user = userEvent.setup();

    localStorage.setItem('eventbook_token', 'fake-user-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 2,
        name: 'Jamie',
        email: 'jamie@example.com',
        role: 'user',
        createdAt: new Date().toISOString(),
      })
    );

    const sampleEvents = [
      {
        id: 1,
        eventCode: 'LIVE-1',
        name: 'Indie Rock Concert',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 12,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 2,
        eventCode: 'FULL-2',
        name: 'Sold Out Comedy',
        venue: 'Club Laugh',
        category: 'theatre',
        dateTime: futureIso(8),
        ticketPrice: 30,
        seatsAvailable: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 3,
        eventCode: 'OLD-3',
        name: 'Already Started Match',
        venue: 'City Stadium',
        category: 'sports',
        dateTime: pastIso(1),
        ticketPrice: 40,
        seatsAvailable: 20,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/events/1/book')) {
        return mockJsonResponse(
          {
            booking: {
              id: 101,
              userId: 2,
              eventId: 1,
              tickets: 2,
              totalPrice: 100,
              bookedAt: new Date().toISOString(),
              status: 'confirmed',
            },
            event: { ...sampleEvents[0], seatsAvailable: 10 },
          },
          201
        );
      }
      if (url.includes('/api/events')) {
        return mockJsonResponse({ events: sampleEvents });
      }
      if (url.includes('/api/bookings/me')) {
        return mockJsonResponse({ bookings: [] });
      }
      return mockJsonResponse({});
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Indie Rock Concert')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /^sold out$/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^event started$/i })).toBeDisabled();

    const bookBtn = screen.getByRole('button', { name: /^book$/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByTestId('booking-total')).toHaveTextContent('$50.00');

    await user.click(within(dialog).getByRole('button', { name: /increase tickets/i }));
    expect(within(dialog).getByTestId('booking-total')).toHaveTextContent('$100.00');

    await user.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/booked 2 ticket\(s\) for indie rock concert/i)).toBeInTheDocument();
    });
  });

  it('shows Cancel button only for confirmed upcoming bookings and exposes Admin Studio to admins', async () => {
    const user = userEvent.setup();

    localStorage.setItem('eventbook_token', 'fake-admin-jwt');
    localStorage.setItem(
      'eventbook_user',
      JSON.stringify({
        id: 1,
        name: 'Admin User',
        email: 'admin@eventbook.com',
        role: 'admin',
        createdAt: new Date().toISOString(),
      })
    );

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/events')) {
        return mockJsonResponse({
          events: [
            {
              id: 10,
              eventCode: 'ADM-10',
              name: 'Tech Conf 2026',
              venue: 'Expo Center',
              category: 'conference',
              dateTime: futureIso(12),
              ticketPrice: 120,
              seatsAvailable: 40,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
        });
      }
      if (url.includes('/api/bookings/me')) {
        return mockJsonResponse({
          bookings: [
            {
              id: 501,
              userId: 1,
              eventId: 10,
              tickets: 2,
              totalPrice: 240,
              bookedAt: new Date().toISOString(),
              status: 'confirmed',
              eventCode: 'ADM-10',
              eventName: 'Tech Conf 2026',
              venue: 'Expo Center',
              category: 'conference',
              eventDateTime: futureIso(12),
              ticketPrice: 120,
            },
            {
              id: 502,
              userId: 1,
              eventId: 11,
              tickets: 1,
              totalPrice: 60,
              bookedAt: new Date().toISOString(),
              status: 'cancelled',
              eventCode: 'OLD-11',
              eventName: 'Cancelled Show',
              venue: 'Old Hall',
              category: 'concert',
              eventDateTime: futureIso(15),
              ticketPrice: 60,
            },
          ],
        });
      }
      return mockJsonResponse({});
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /my bookings/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));
    await waitFor(() => {
      expect(screen.getByText('Tech Conf 2026')).toBeInTheDocument();
    });
    // Only 1 Cancel button (for confirmed upcoming booking, not for cancelled booking)
    expect(screen.getAllByRole('button', { name: /^cancel$/i })).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: /admin studio/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add new event/i })).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});
