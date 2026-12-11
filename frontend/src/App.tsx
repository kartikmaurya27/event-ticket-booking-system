import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiClient } from './api/client';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthPage } from './components/AuthPage';
import { BookTicketsModal } from './components/BookTicketsModal';
import { EventCard } from './components/EventCard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { SearchFilterBar } from './components/SearchFilterBar';
import {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User,
} from './types/api';

const TOKEN_STORAGE_KEY = 'eventbook_token';
const USER_STORAGE_KEY = 'eventbook_user';

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [selectedEventForBooking, setSelectedEventForBooking] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 4500);
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setAdminEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  const loadEvents = useCallback(async (authToken: string) => {
    setLoadingEvents(true);
    try {
      const data = await apiClient.getEvents(authToken, false);
      setEvents(data.events);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  }, [showToast]);

  const loadAdminEvents = useCallback(async (authToken: string) => {
    try {
      const data = await apiClient.getEvents(authToken, true);
      setAdminEvents(data.events);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load admin events');
    }
  }, [showToast]);

  const loadBookings = useCallback(async (authToken: string) => {
    setLoadingBookings(true);
    try {
      const data = await apiClient.getMyBookings(authToken);
      setBookings(data.bookings);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (!token || !user) return;
    loadEvents(token);
    loadBookings(token);
    if (user.role === 'admin') {
      loadAdminEvents(token);
    }
  }, [token, user, loadEvents, loadBookings, loadAdminEvents]);

  const handleAuthSuccess = (auth: AuthResponse) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, auth.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
    setToken(auth.token);
    setUser(auth.user);
    setActiveTab('events');
  };

  const handleSearch = async (filters: EventSearchFilters) => {
    if (!token) return;
    setLoadingEvents(true);
    try {
      const data = await apiClient.searchEvents(token, filters);
      setEvents(data.events);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleBookConfirm = async (eventId: number, tickets: number) => {
    if (!token) return;
    const result = await apiClient.bookTickets(token, eventId, tickets);
    setSelectedEventForBooking(null);
    showToast(
      'success',
      `Booked ${result.booking.tickets} ticket(s) for ${result.event.name}!`
    );
    await Promise.all([
      loadEvents(token),
      loadBookings(token),
      user?.role === 'admin' ? loadAdminEvents(token) : Promise.resolve(),
    ]);
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!token) return;
    try {
      await apiClient.cancelBooking(token, bookingId);
      showToast('success', 'Booking cancelled and seats restored.');
      await Promise.all([
        loadEvents(token),
        loadBookings(token),
        user?.role === 'admin' ? loadAdminEvents(token) : Promise.resolve(),
      ]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Cancellation failed');
    }
  };

  const handleCreateEvent = async (payload: EventPayload) => {
    if (!token) return;
    const res = await apiClient.createEvent(token, payload);
    showToast('success', `Event "${res.event.name}" created.`);
    await Promise.all([loadEvents(token), loadAdminEvents(token)]);
  };

  const handleUpdateEvent = async (eventId: number, payload: Partial<EventPayload>) => {
    if (!token) return;
    const res = await apiClient.updateEvent(token, eventId, payload);
    showToast('success', `Event "${res.event.name}" updated.`);
    await Promise.all([loadEvents(token), loadAdminEvents(token), loadBookings(token)]);
  };

  const handleDeleteEvent = async (eventId: number) => {
    if (!token) return;
    try {
      await apiClient.deleteEvent(token, eventId);
      showToast('success', 'Event deleted.');
      await Promise.all([loadEvents(token), loadAdminEvents(token), loadBookings(token)]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    if (!token) return;
    const res = await apiClient.addSeats(token, eventId, seats);
    showToast('success', `Added seats. "${res.event.name}" now has ${res.event.seatsAvailable} seats.`);
    await Promise.all([loadEvents(token), loadAdminEvents(token)]);
  };

  if (!token || !user) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50">
          <div
            role="status"
            className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' && (
          <div className="space-y-6">
            <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-6 text-white shadow-md sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Discover Upcoming Live Events
                  </h1>
                  <p className="mt-1.5 text-sm text-indigo-100">
                    Search by venue, category, date, or price and reserve seats instantly.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur-sm">
                  <p className="text-xs font-medium uppercase tracking-wider text-indigo-100">
                    Available Shows
                  </p>
                  <p className="text-2xl font-bold">{events.length}</p>
                </div>
              </div>
            </div>

            <SearchFilterBar onSearch={handleSearch} onReset={() => loadEvents(token)} />

            {loadingEvents ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <Calendar className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  No matching upcoming events
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try adjusting your search filters or check back later.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {events.map((evt) => (
                  <EventCard
                    key={evt.id}
                    event={evt}
                    onBookClick={(selected) => setSelectedEventForBooking(selected)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <MyBookingsPage
            bookings={bookings}
            loading={loadingBookings}
            onCancelBooking={handleCancelBooking}
          />
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminDashboard
            events={adminEvents}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      {selectedEventForBooking && (
        <BookTicketsModal
          event={selectedEventForBooking}
          onClose={() => setSelectedEventForBooking(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}

export default App;
