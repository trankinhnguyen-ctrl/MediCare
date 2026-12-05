# MediCare

A TypeScript mock implementation of a doctor-patient appointment system. It has no HTTP server, database, real OTP provider, or payment integration.

## Requirements

- Node.js 22+
- npm

## Install and run

```bash
npm install
npm run build
NODE_ENV=demo OTP_DEBUG_ENABLED=true npm start
```

The same demo configuration is enabled automatically by `npm start`. In production, OTP debug remains disabled regardless of `OTP_DEBUG_ENABLED`.

For tests:

```bash
npm test
```

## Architecture

The project follows UI-independent layers:

- `src/models`: entity types and shared API-compatible structures
- `src/data`: in-memory mock data
- `src/repositories`: mock data access
- `src/services`: validation and business logic
- `src/api`: finalized function-based API contracts
- `src/tests`: Node test runner integration tests

## API usage

Import functions from `src/api` or `dist/api` after compilation. Every response uses the discriminated `ApiResponse<T>` shape.

## Simulated behavior

- OTP contains six digits and expires after five minutes.
- OTP requests invalidate previous challenges.
- Login creates an in-memory patient session.
- Mock schedules are generated for 15 UTC dates from the current date.
- PENDING and CONFIRMED appointments occupy capacity.
- Cancellation requires at least 24 hours notice.
- Booking is limited to the next seven days.
- Notification failures are isolated from successful appointment operations.

## Implementation notes

- Repositories share in-memory arrays within one Node process.
- Data resets whenever the process starts.
- `ALTERNATIVE_DOCTOR_NOT_FOUND` is retained as an explicit domain error required by the finalized design.
- This project is for function-based integration and demonstration, not HTTP deployment.# MediCare
# MediCare
