# Test Report — EventBook Ticket Booking System

**Generated:** 2026-12-11  
**Test Frameworks:** Vitest (`v3.2.7`), Supertest (`v7.0.0`), React Testing Library (`v16.2.0`), Playwright (`playwright-core` + Chrome headless)

---

## 1. Summary

| Suite | Test Files | Passed | Failed | Skipped | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| Backend API & Domain Tests | 4 | 32 | 0 | 0 | PASS |
| Frontend React Component Tests | 1 | 3 | 0 | 0 | PASS |
| Live Browser E2E Verification | 1 script | All flows | 0 console/page errors | 0 | PASS |
| **Total Automated Tests** | **5** | **35** | **0** | **0** | **PASS** |

---

## 2. Backend Integration & Unit Test Suites (`backend/tests/`)

Command: `cd backend && npm run test:coverage`

- **`tests/auth.test.ts` (9/9 passed)**
  - Registers standard users and returns JWT without leaking password hash
  - Registers admin users when a valid `adminInviteCode` is provided
  - Rejects unauthorized admin self-registration (`403`)
  - Rejects duplicate emails case-insensitively (`409`)
  - Validates name, email format, and password length (`400`)
  - Authenticates valid credentials case-insensitively (`200`) and rejects invalid/missing credentials (`401`/`400`)
- **`tests/events.test.ts` (9/9 passed)**
  - Enforces JWT authentication (`401`) and admin-only RBAC for create/update/delete (`403`)
  - Creates events with all required attributes (`201`) and enforces case-insensitive unique `eventCode` (`409`)
  - Validates ticket price and integer seat counts (`400`)
  - Lists upcoming events sorted chronologically (`GET /api/events`)
  - Searches events by `name`, `venue`, `category`, price range (`minPrice`/`maxPrice`), and date range (`startDate`/`endDate`)
  - Supports updating an event with its own code while rejecting conflicting codes (`409`), and deleting events (`200`/`404`)
- **`tests/bookings.test.ts` (9/9 passed)**
  - Books tickets atomically, computes `totalPrice` snapshot at booking time, stores `confirmed` booking, and decrements `seatsAvailable`
  - Rejects invalid ticket counts (`0`, negative, float, string, missing) without modifying `seatsAvailable`
  - Rejects bookings exceeding `seatsAvailable` (`409`) without modifying `seatsAvailable`
  - Rejects booking past events (`400`) and missing events (`404`)
  - Allows admin `POST /api/events/:id/add-seats` and rejects non-admin (`403`) or invalid counts (`400`)
  - Isolates `GET /api/bookings/me` to the authenticated user with joined event details
  - Cancels confirmed bookings, restores seats atomically, prevents double cancellation (`409`), blocks other users/admins (`403`), and prevents cancellation after event start (`400`)
- **`tests/edgeCases.test.ts` (5/5 passed)**
  - Verifies `/api/health` (`200`)
  - Rejects malformed/tampered JWTs and non-Bearer schemes (`401`)
  - Rejects invalid non-positive/non-numeric route IDs (`400`)
  - Rejects inverted search ranges (`minPrice > maxPrice`, `startDate > endDate`) (`400`)
  - Returns `404` for missing booking cancellation and missing event seat additions

### Backend Code Coverage (`@vitest/coverage-v8`)

```text
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   92.65 |    86.46 |   97.64 |   92.65 |
 src               |     100 |      100 |     100 |     100 |
  app.ts           |     100 |      100 |     100 |     100 |
 src/controllers   |   94.78 |    81.08 |     100 |   94.78 |
 src/db            |   86.66 |       50 |     100 |   86.66 |
 src/errors        |     100 |      100 |     100 |     100 |
 src/middleware    |   80.43 |    78.57 |     100 |   80.43 |
 src/repositories  |   92.23 |    89.09 |    92.3 |   92.23 |
 src/routes        |     100 |      100 |     100 |     100 |
 src/services      |   91.61 |    87.14 |     100 |   91.61 |
 src/utils         |     100 |       80 |     100 |     100 |
```

---

## 3. Frontend Component Tests (`frontend/src/__tests__/App.test.tsx`)

Command: `cd frontend && npm test`

- **3/3 passed**:
  1. Renders login and registration tabs, fills demo user credentials, authenticates, and hides Admin Studio from standard users.
  2. Disables the `Book` button on sold-out (`0` seats) and past/started events, opens the booking modal, increments quantity, verifies live total calculation (`$50.00` -> `$100.00`), and confirms booking.
  3. Displays the `Cancel` button exclusively on confirmed upcoming bookings in `My Bookings` and exposes `Admin Studio` (`Add New Event`, `Add Seats`, `Edit`, `Delete`) to admin users.

---

## 4. Build & Live E2E Verification

- `backend`: `npm run build` (`tsc`) passed with 0 errors.
- `frontend`: `npm run build` (`tsc -b && vite build`) passed with 0 errors (`dist/assets/index-ASf9-Oft.js`).
- Live Chrome E2E verification against `http://localhost:5173` (proxied to Express + SQLite on `:4000`): verified login, upcoming events display, booking modal live calculation, booking confirmation, `My Bookings` cancellation with seat restoration, and `Admin Studio` access with **0 console or page errors**.
