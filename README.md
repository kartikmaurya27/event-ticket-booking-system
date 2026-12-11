# EventBook — Full-Stack Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)**, clean **SOLID** architecture, **Node.js / TypeScript / Express / SQLite** on the backend, and **React / TypeScript / Tailwind CSS / Vite** on the frontend.

---

## Features

### Backend RESTful API
- **JWT Authentication & RBAC**: Secure user registration and login (`bcryptjs` password hashing + `jsonwebtoken`), with role-based access control (`user` vs `admin`). Admin registration is protected by an invite code, and a default admin + sample events are seeded automatically for local use.
- **Persistent SQLite Database**: File-backed SQLite database (`node:sqlite` `DatabaseSync`) with foreign keys, WAL journaling, and ACID transactions (`BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK`) for atomic ticket booking and cancellation.
- **Events Management**:
  - `POST /api/events` (Admin only) — Create an event with unique case-insensitive `eventCode`.
  - `GET /api/events` (Protected) — List all upcoming events sorted chronologically.
  - `GET /api/events/search` (Protected) — Filter by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - `PUT /api/events/:id` (Admin only) — Update event details while enforcing unique `eventCode`.
  - `DELETE /api/events/:id` (Admin only) — Delete an event.
- **Bookings & Seat Inventory**:
  - `POST /api/events/:id/book` (Protected) — Book whole-number tickets (`>= 1`, `<= seatsAvailable`, event not in the past), store a price-at-booking snapshot, and atomically decrement seats.
  - `POST /api/events/:id/add-seats` (Admin only) — Add seats to an existing event.
  - `GET /api/bookings/me` (Protected) — View the authenticated user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` (Protected) — Cancel a confirmed booking before the event starts (owner only), mark as `cancelled`, restore seats atomically, and reject double cancellations.

### Frontend Single-Page Application (SPA)
- **Authentication**: Clean Login & Registration views with validation and one-click demo account fillers.
- **Upcoming Events Dashboard**: Responsive card grid with category badges, event codes, venue/schedule details, live seat counts, and automatic `Book` button disabling when an event is sold out or has already started.
- **Multi-Criteria Search & Filtering**: Filter by event name, venue, category, date range, and price range.
- **Booking Modal**: Quantity stepper with real-time total price calculation.
- **My Bookings**: Summary counters, booking history cards, and `Cancel` button shown only for eligible confirmed upcoming bookings.
- **Admin Studio**: Full event management table with Create Event, Edit Event, Add Seats, and Delete actions.

---

## Screenshots

### 1. Sign In & Registration
![EventBook Login](docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Search
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Ticket Booking Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & Cancellation
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio
![Admin Studio](docs/screenshots/05-admin-studio.png)

---

## Architecture & Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── app.ts                 # Composition root (Dependency Injection)
│   │   ├── server.ts              # HTTP entry point & startup seeding
│   │   ├── db/
│   │   │   ├── database.ts        # SQLite schema & connection setup
│   │   │   └── seed.ts            # Idempotent demo users & sample events
│   │   ├── errors/AppError.ts     # Domain HTTP error hierarchy
│   │   ├── middleware/            # JWT auth, admin guard, error handler
│   │   ├── repositories/          # SQLite repository implementations
│   │   ├── services/              # AuthService, EventService, BookingService
│   │   ├── controllers/           # Thin Express HTTP controllers
│   │   ├── routes/                # Express routers
│   │   ├── types/models.ts        # Domain models & repository interfaces
│   │   └── utils/requestParams.ts # Shared route parameter validation
│   └── tests/                     # Vitest + Supertest integration tests
├── frontend/
│   └── src/
│       ├── api/client.ts          # Typed REST API client
│       ├── components/            # AuthPage, Navbar, EventCard, SearchFilterBar,
│       │                          # BookTicketsModal, MyBookingsPage, AdminDashboard
│       ├── utils/formatters.ts    # Currency, date, and badge helpers
│       └── __tests__/App.test.tsx # Vitest + React Testing Library tests
├── docs/screenshots/              # Application UI screenshots
├── prompts/                       # Raw AI session transcript
├── TEST_REPORT.md                 # Full test & coverage summary
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** v22.5+ or v24+ (uses built-in `node:sqlite`)
- **npm** v10+

### 1. Start the Backend API

```bash
cd backend
npm install
cp .env.example .env   # optional: defaults work out of the box
npm run dev
```

The API server runs at `http://localhost:4000`, creates `backend/data/database.sqlite`, and seeds sample events plus two demo accounts:
- **Standard User**: `user@eventbook.com` / `User@123`
- **Admin User**: `admin@eventbook.com` / `Admin@123`

### 2. Start the Frontend SPA

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://localhost:4000`).

### 3. Running Tests & Builds

```bash
# Backend TypeScript check & tests with coverage
cd backend
npm run build
npm run test:coverage

# Frontend TypeScript/Vite build & component tests
cd ../frontend
npm run build
npm test
```

See [TEST_REPORT.md](TEST_REPORT.md) for the complete test suite and coverage report.

---

## API Reference

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`user` default, `admin` with invite code) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Auth | List all upcoming events |
| `GET` | `/api/events/search` | Auth | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Auth | Book `{ tickets }` for an upcoming event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add `{ seats }` to an event |
| `GET` | `/api/bookings/me` | Auth | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Auth | Cancel own booking before event start & restore seats |

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini 4 Hydrogen)** inside the workspace IDE/agent environment.

### How I Used AI
1. **Architecture & TDD Planning**: Used Antigravity to structure the backend into clean SOLID layers (repository interfaces, services, controllers, and dependency-injected composition root in `app.ts`) and to plan Red-Green-Refactor cycles for Authentication, Events, and Bookings.
2. **Test-First Implementation**: Generated Supertest + Vitest integration test suites first (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`), verified failing Red states, implemented each layer to reach Green, and refactored shared route ID parsing into `utils/requestParams.ts`.
3. **Database & Transaction Logic**: Leveraged AI assistance to write `SqliteBookingRepository` using explicit SQLite `BEGIN IMMEDIATE` / `COMMIT` / `ROLLBACK` transactions so concurrent seat reservations and cancellations remain atomic.
4. **Frontend UI & Verification**: Used AI to scaffold the React + TypeScript + Tailwind CSS components, write React Testing Library tests, and run headless Chrome verification via Playwright to inspect rendered UI states and capture screenshots.

### Reflection on Workflow Impact
Working with an AI coding assistant in a strict TDD loop kept implementation focused and verifiable: writing tests before code caught edge cases early (such as case-insensitive duplicate `eventCode` checks, preserving historical `totalPrice` snapshots when event prices change, and preventing double cancellations). Reviewing every generated module, running `tsc` type checks, and executing live browser tests ensured all business rules and UI interactions worked end-to-end rather than relying on assumptions.

### Prompt History
Full unedited session transcripts are stored in [`prompts/`](prompts/).
