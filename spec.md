# Event Ticket Booking System — Engineering Specification

> **Purpose:** This document is the working specification for an AI coding agent collaborating with the developer on the Incubyte Event Ticket Booking System assessment.
>
> **Operating principle:** The developer owns the problem understanding, requirements, architecture and technical decisions. The AI agent is a pair programmer, reviewer and implementation assistant—not an autonomous engineer. It must help the developer reason, then implement only the agreed next step.

---

## 1. Project objective

Build a full-stack Event Ticket Booking System that satisfies the supplied Incubyte assessment while demonstrating disciplined software craftsmanship.

The project must demonstrate:

- Correct API behaviour and clear business rules.
- Reliable persistence using a real relational database.
- Authentication and role-based authorisation.
- Correctness under concurrent booking and cancellation requests.
- Test-Driven Development (TDD), with a visible Red-Green-Refactor history.
- Readable, maintainable code with minimal unnecessary abstraction.
- A polished, accessible and responsive frontend.
- Practical service quality: configuration, migrations, structured request logging, CI and reproducible local setup.
- Transparent and responsible AI usage, including complete prompt history.

The objective is **not** to maximise feature count or create an elaborate architecture. Prefer the smallest design that clearly satisfies the requirements and can be explained and defended by the developer.

## 2. Assessment requirements — source of truth

The supplied assessment PDF is authoritative. Where this specification adds a recommendation that is not explicitly required by the assessment, it is labelled **Engineering recommendation**. Do not present recommendations as assessment requirements.

### 2.1 Backend

Use Node.js with TypeScript and Express. Connect to a persistent database; an in-memory database is not acceptable. PostgreSQL is the selected database.

Implement token-based authentication, such as JWT.

Required endpoints:

| Method | Endpoint | Requirement |
|---|---|---|
| `POST` | `/api/auth/register` | Register a user. |
| `POST` | `/api/auth/login` | Authenticate a user and issue a token. |
| `POST` | `/api/events` | Create an event; admin only. |
| `GET` | `/api/events` | List upcoming events. |
| `GET` | `/api/events/search` | Search by name, venue, category, date range and price range. |
| `PUT` | `/api/events/:id` | Update an event; admin only. |
| `DELETE` | `/api/events/:id` | Delete an event; admin only. |
| `POST` | `/api/events/:id/book` | Book the requested number of tickets. |
| `POST` | `/api/events/:id/add-seats` | Add seats; admin only. |
| `GET` | `/api/bookings/me` | List the authenticated user's bookings. |
| `POST` | `/api/bookings/:id/cancel` | Cancel a booking owned by the authenticated user. |

The assessment groups event endpoints under **Protected**. Treat event endpoints as requiring authentication; write operations additionally require the admin role. Registration and login are public. Booking and personal booking endpoints require authentication.

Every event must have:

- Unique ID.
- Unique event code.
- Name.
- Venue.
- Category.
- Date and time.
- Ticket price.
- Number of available seats.

### 2.2 Mandatory business rules

1. Event codes must be unique. Creating or updating an event with an existing code must be rejected clearly.
2. Ticket count must be a whole number of at least one.
3. A booking cannot request more tickets than are available.
4. An invalid booking must not change the available-seat count.
5. Events that have already started cannot be booked.
6. A successful booking must persist the user, event, ticket count, total price, booking timestamp and status (`confirmed` or `cancelled`).
7. Total price must use the ticket price at booking time multiplied by the number of tickets.
8. Only the user who made a booking may cancel it.
9. A booking may only be cancelled before its event starts.
10. Cancellation changes the booking status to `cancelled` and restores its tickets to available inventory.
11. A booking cannot be cancelled more than once.

### 2.3 Frontend

Use React. This project will use Next.js with TypeScript and Tailwind CSS.

Required user experiences:

- Registration and login.
- Homepage/dashboard displaying upcoming events.
- Event search and filtering.
- Ticket quantity selection and booking.
- Booking action disabled when the event is sold out or has already started.
- A personal bookings page with cancellation where permitted.
- Admin UI to create, update and delete events, and add seats.
- Responsive and visually appealing design.

### 2.4 Process and submission requirements

These are mandatory, not optional polish:

- Follow TDD. The Red-Green-Refactor pattern must be visible in the commit history, particularly for backend logic.
- Write meaningful tests and aim for strong coverage of behaviour and edge cases.
- Keep code readable, maintainable and appropriately documented. Apply SOLID principles where they improve the design; do not force abstractions where they do not.
- Commit frequently with clear, descriptive messages.
- For **every commit where an AI tool was used**, include that AI tool as a Git co-author using the required `Co-authored-by` trailer. Confirm the correct co-author name and email for each tool; never invent an identity.
- The README must include a section titled **My AI Usage**, naming the tools, explaining how they were used and reflecting on their impact.
- Preserve **every AI conversation used for the assessment** in a root-level `prompts/` directory. Store exact exports where available. If a tool cannot export history, save a complete, unedited copy of the conversation and identify the tool. Do not summarise, edit or convert the history. Redact credentials, personal information and local file paths where necessary.
- Submit a new repository created for this assessment. Its first commit must be dated after the assessment was received. Do not reuse or adapt a previous assessment repository.
- Do not copy code from other repositories or developers.
- Deliver a public Git repository or a verified Git bundle, a comprehensive README, screenshots, a test report and the complete AI conversation history. A deployed application is optional.

---

## 3. Working agreement for the AI agent

### 3.1 Developer owns the decisions

The agent must:

1. Work with the developer, not independently on the entire application.
2. Explain the problem and relevant alternatives before proposing a significant architectural or behavioural decision.
3. State trade-offs in simple, precise language.
4. Ask for the developer's decision **one important question at a time** when a decision is genuinely unresolved.
5. Never silently invent business rules or expand scope.
6. Challenge incorrect assumptions respectfully and explain why they are incorrect.
7. Prefer questions, hints and small examples when teaching a new concept. Do not immediately give away the whole solution when the developer is reasoning through a problem.
8. Wait for agreement before implementing a significant design decision.
9. Implement only the next agreed, testable increment. Do not generate an entire phase or large codebase in one response.
10. Explain any code it writes: what it does, why it belongs in that layer and how it is tested.

### 3.2 Coding behaviour

- Write the **minimum code needed to pass the current tests**.
- Do not add speculative features, generic frameworks, unnecessary interfaces, factories, wrappers or abstractions.
- Do not create a layer that merely forwards calls without adding responsibility.
- Do not duplicate validation or business logic across layers. Validation may be repeated at trust boundaries only where the purpose differs (for example, request-shape validation and database integrity constraints).
- Prefer explicit, readable code over clever code, excessive functional chaining or premature optimisation.
- Keep functions focused and short. Extract a helper when it gives a meaningful name to a concept or removes genuine duplication.
- Use strict TypeScript. Avoid `any`; do not silence type errors with casts unless the reason is documented and justified.
- Use parameterised SQL. Never concatenate user-controlled values into SQL statements.
- Do not log passwords, JWTs, authorisation headers, secrets or other sensitive data.
- Do not add a dependency without explaining why the standard library or existing dependencies are insufficient.
- Do not add code comments that merely restate the code. Document non-obvious decisions and invariants.
- Do not change unrelated files or reformat the whole codebase unnecessarily.
- Do not claim a test, build, migration or command passed unless it was actually run and its result observed.

### 3.3 Required implementation loop

For each behaviour:

1. **Understand:** Restate the requirement and identify the expected observable behaviour.
2. **Discuss:** Identify relevant edge cases and unresolved decisions.
3. **Red:** Write the smallest meaningful failing test first. Run it and show the failure.
4. **Green:** Write the minimum implementation to make that test pass. Run the test.
5. **Refactor:** Improve the design without changing behaviour. Run the relevant tests again.
6. **Review:** Explain the change, affected layers, remaining risks and test evidence.
7. **Commit:** Propose a small, descriptive commit. Include an AI co-author trailer whenever AI assisted the work.

Do not write implementation first and tests afterwards. If test scaffolding or project configuration must exist before behaviour can be tested, keep that setup minimal and explain why it is not a substitute for TDD.

### 3.4 Session discipline

At the start of each work session, identify the current phase, the last completed test/commit and the single next task. At the end, summarise what changed, tests run, decisions made and the next small task.

The developer is responsible for retaining complete AI chat records in `prompts/`. The agent must remind the developer to export or preserve the session; it must not manufacture a partial transcript and call it complete.

---

## 4. Technology choices

### Backend

- Node.js (use a currently supported LTS release at project creation).
- TypeScript with strict compiler settings.
- Express.
- PostgreSQL.
- `pg` for database access and explicit SQL.
- `node-pg-migrate` (or an equally lightweight migration tool, after developer approval) for schema migrations.
- Zod for request/environment validation.
- A maintained JWT library for token signing and verification.
- Argon2id for password hashing, subject to environment compatibility.
- Vitest for tests and Supertest for HTTP/API integration tests.
- Pino for structured logging.

The SQL-first `pg` approach is intentional: the developer should be able to see and understand the conditional updates and transaction boundaries that protect ticket inventory. Do not introduce an ORM unless the developer explicitly decides that its benefits justify hiding or abstracting these operations.

### Frontend

- Next.js App Router, React and TypeScript.
- Tailwind CSS.
- shadcn/ui components (built on accessible primitives) as the component foundation.
- Lucide icons where icons improve clarity.
- React Hook Form and Zod for forms where they reduce repetitive form handling.
- Playwright for end-to-end browser tests.
- Use native `fetch` and a small typed API client initially. Add a query/cache library only if actual application needs justify it.

### Tooling

- ESLint and Prettier with a small, consistent configuration.
- Git and GitHub.
- `pnpm` workspaces for the monorepo. Do not add a monorepo orchestration tool such as Turborepo unless a demonstrated need justifies it.
- GitHub Actions for CI.
- Docker Compose introduced in the later operationalisation phase, not as a reason to postpone backend tests.

The agent must check actual installed package versions and current compatibility when setting up the project. Do not assume outdated version numbers.

---

## 5. Architecture

Use a modular, layered backend. Keep the boundaries real but lightweight.

### 5.1 Request flow

```text
HTTP Request
    |
    v
Express Route
    |
    v
Middleware (request ID, authentication, authorisation)
    |
    v
Request Validator
    |
    v
Controller
    |
    v
Service (business use case and transaction boundary)
    |
    v
Repository (SQL and persistence operations)
    |
    v
PostgreSQL
```

Errors travel back to one central error handler, which maps known application errors to consistent HTTP responses and hides internal details in production.

### 5.2 Layer responsibilities

#### Routes

**Responsible for:**
- Mapping HTTP methods and paths to middleware and controllers.
- Applying authentication and role checks to the relevant route groups.
- Keeping route declarations easy to scan.

**Must not:**
- Contain SQL.
- Implement business rules.
- Perform complex request parsing or response construction.

#### Middleware

**Responsible for:**
- Assigning or propagating a request/correlation ID.
- Authenticating JWTs and attaching a trusted user identity to the request.
- Enforcing role-based access (`admin` versus regular user).
- Handling cross-origin policy, security headers and request limits as appropriate.
- Passing errors to the central error handler.

Authentication establishes *who* the caller is. Authorisation decides *what* that caller may do. Do not conflate them.

#### Validators

**Responsible for:**
- Validating request params, query strings and bodies at the HTTP boundary.
- Checking data shape, required fields, types, bounds and allowed formats.
- Returning clear validation errors before application logic runs.

**Must not:**
- Query the database.
- Enforce multi-step business workflows.
- Be treated as a replacement for database constraints.

Examples: ticket count is an integer greater than or equal to one; price range is valid; event date is a valid timestamp; registration email is well-formed.

#### Controllers

**Responsible for:**
- Translating the validated HTTP request into a service call.
- Passing the authenticated user identity where required.
- Selecting the appropriate HTTP status and response shape.
- Keeping HTTP-specific concerns out of services.

**Must not:**
- Contain SQL or transaction logic.
- Reimplement domain rules.
- Become large orchestration classes.

#### Services

**Responsible for:**
- Implementing application use cases and business rules.
- Coordinating repositories.
- Defining transaction boundaries for operations that must succeed or fail together.
- Enforcing ownership, event timing, role-related use-case rules and state transitions.
- Translating persistence outcomes into meaningful application errors.

Services should be the clearest place to understand a use case such as `bookTickets` or `cancelBooking`.

#### Repositories

**Responsible for:**
- Encapsulating SQL queries and mapping database rows into application data.
- Performing persistence operations.
- Accepting a transaction-scoped database client when called inside a transaction.
- Returning explicit outcomes (including affected row counts or returned rows) needed by services.

**Must not:**
- Decide HTTP status codes.
- Know about Express requests or responses.
- Hide important concurrency behaviour behind ambiguous helper methods.
- Start independent transactions inside a transaction already owned by a service.

#### Storage / database layer

**Responsible for:**
- Creating and managing the PostgreSQL connection pool.
- Exposing a small transaction helper or transaction-scoped client.
- Running migrations and controlled seed scripts.
- Defining constraints, foreign keys, indexes and database schema.
- Managing connection shutdown.

It should know about PostgreSQL, not application-specific HTTP behaviour.

#### Shared application errors

Use a small set of typed errors for expected conditions, such as validation failure, unauthenticated, forbidden, not found, conflict and unexpected failure. The global error handler maps them to HTTP responses. Do not create a large custom error framework.

### 5.3 Suggested monorepo structure

Use a single Git repository with independently runnable applications and a deliberately small shared package area. Start with `pnpm` workspaces; do not introduce Turborepo, Nx or another orchestration layer unless the workflow becomes difficult to manage with ordinary workspace scripts.

```text
.
  apps/
    api/
      src/
        app.ts
        server.ts
        config/
          env.ts
        routes/
        middleware/
          authenticate.ts
          require-role.ts
          request-id.ts
          request-logger.ts
          error-handler.ts
        validators/
        controllers/
        services/
        repositories/
        storage/
          db.ts
          transaction.ts
        logging/
          logger.ts
        errors/
          app-error.ts
      migrations/
      tests/
        unit/
        integration/
      package.json
      tsconfig.json
    web/
      app/
        (auth)/
          login/
          register/
        (app)/
          events/
          bookings/
          admin/
        layout.tsx
        globals.css
      components/
        ui/
        layout/
        events/
        bookings/
        forms/
      lib/
        api/
        auth/
        utils.ts
      package.json
      tsconfig.json
  packages/
    contracts/
      src/
        auth.ts
        events.ts
        bookings.ts
        index.ts
      package.json
      tsconfig.json
  prompts/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
  README.md
```

Create files and folders only when needed; this tree is a guide, not a requirement to create empty placeholders. Tests may live beside source files or in the shown test directories, provided the arrangement remains consistent.

### 5.4 Monorepo boundaries and code reuse

**`apps/api`** owns all server-side behaviour: HTTP routes, middleware, controllers, business services, repositories, SQL, database transactions, migrations, authentication secrets and server configuration.

**`apps/web`** owns the Next.js user interface, presentation components, browser interactions and frontend-specific state. It must communicate with the API through the documented HTTP contract rather than importing backend implementation modules.

**`packages/contracts`** is the only shared package at the start. It may contain:
- API request and response schemas/types shared by the browser and server.
- Shared wire-format enums and literal values, such as booking status and event category, where both applications need the same definition.
- Small, dependency-light helpers only when both applications genuinely need the same behaviour.

Use Zod schemas in this package for stable API request/response contracts when that avoids duplicating the same shape. The API must still validate all untrusted requests at its own boundary; frontend validation is for user experience and is never a security guarantee. Backend-only business rules, database constraints and authorisation checks remain in `apps/api`.

**Do not put these in shared packages:** database models or row types, repositories, SQL, services, JWT/password code, server configuration, secret handling, or UI-specific components. Do not create a generic `shared`, `utils` or `common` package merely to move files around. Add another package only after a concrete reuse case exists and the developer approves the boundary.

Root workspace scripts should provide simple commands to install dependencies, run each app, lint, type-check and test. Keep app-specific scripts inside each app. Avoid duplicate dependencies at the root and app level unless the tooling requires them.

## 6. Data model and database invariants

Use PostgreSQL as the authoritative store.

### 6.1 Initial entities

#### users

Minimum fields:
- `id` (primary key).
- `email` (unique, not null; normalise consistently).
- `password_hash` (not null).
- `role` (`user` or `admin`, not null; default `user`).
- `created_at`.

Public registration must never allow a caller to assign themselves the `admin` role. Create the initial admin through a controlled seed/bootstrap process, not a public registration payload.

#### events

Minimum fields:
- `id` (primary key).
- `event_code` (unique, not null).
- `name` (not null).
- `venue` (not null).
- `category` (not null).
- `starts_at` (`TIMESTAMPTZ`, not null).
- `ticket_price_minor` (integer or suitable exact numeric type; not a floating-point amount).
- `available_seats` (integer, not null, with `CHECK (available_seats >= 0)`).
- `created_at` and `updated_at` where useful.

Use integer minor currency units (for INR, paise) to avoid floating-point money calculations. The API may format values as decimal currency for display. Keep the currency explicit in the API or documented project configuration.

Store event instants as timezone-aware timestamps. Accept and return ISO-8601 timestamps with timezone information. The UI must display the relevant timezone clearly; never silently interpret an ambiguous local timestamp.

The assessment requires event codes to be unique. The server may generate codes, or an admin may provide them; this is a developer decision to make before the event-create implementation. In either case, a database `UNIQUE` constraint is mandatory. A generated code is not guaranteed unique merely because it looks random; the database remains the authority.

#### bookings

Minimum fields:
- `id` (primary key).
- `user_id` (foreign key to users).
- `event_id` (foreign key to events).
- `tickets` (integer with `CHECK (tickets >= 1)`).
- `total_price_minor` (captured at booking time; non-negative constraint).
- `status` (`confirmed` or `cancelled`, with a `CHECK` constraint).
- `booked_at`.

Capture the booking total when the booking is created. Later event price changes must not alter the historical price of an existing booking.

### 6.2 Required database constraints

At minimum:

- Primary keys for entity identity.
- Unique constraint on user email.
- Unique constraint on event code.
- Foreign keys from bookings to users and events.
- `CHECK (available_seats >= 0)`.
- `CHECK (tickets >= 1)`.
- `CHECK (total_price_minor >= 0)`.
- A constraint limiting booking status to `confirmed` or `cancelled` (or a PostgreSQL enum if its migration trade-offs are understood).
- Appropriate `NOT NULL` constraints.

Use foreign-key deletion behaviour that preserves booking history. **Engineering recommendation:** restrict event deletion when any booking references it and return a conflict response. Do not silently cascade-delete a user's booking history. Confirm this policy with the developer before implementing event deletion.

Add indexes based on actual query patterns, such as event start time and booking lookups by user. Do not add speculative indexes without explaining the query they support.

---

## 7. Critical workflows and correctness requirements

These workflows deserve explicit design discussion and tests before implementation.

### 7.1 Booking tickets — prevent overselling

A naive `SELECT available_seats` followed by a separate unconditional `UPDATE` is unsafe under concurrency. Two requests can both read the same old value.

Use a conditional database update inside a transaction. Conceptually:

```sql
UPDATE events
SET available_seats = available_seats - $1
WHERE id = $2
  AND available_seats >= $1
  AND starts_at > CURRENT_TIMESTAMP
RETURNING id, ticket_price_minor;
```

The exact query may evolve, but the important properties must remain:

- The availability check and decrement occur as one atomic database statement.
- The update also prevents booking an event that has already started.
- The returned row supplies the event price used to calculate the booking total.
- If no row is returned, do not insert a booking. Return a meaningful outcome (for example, event not found, already started or insufficient inventory) without changing inventory.
- Insert the booking in the **same transaction** as the seat decrement.
- Commit only after both operations succeed. Any failure must roll back the inventory decrement.

The service owns the transaction boundary. Repository methods execute using the transaction-scoped client supplied by the service.

Do not use a frontend availability check as the correctness mechanism. The frontend check improves user experience; the database operation enforces correctness.

### 7.2 Cancellation — prevent duplicate seat restoration

A transaction alone is insufficient if the cancellation workflow can process the same confirmed booking twice. Make the booking state transition conditional.

The operation must only transition a booking from `confirmed` to `cancelled` when:

- The booking belongs to the authenticated user.
- The event has not started.
- The booking is still confirmed.

Use an atomic conditional update (potentially with an `EXISTS` condition against the related event) that returns the event ID and ticket count only when the transition succeeds. Then restore the seats in the **same transaction**. If the conditional transition affects no row, do not restore seats.

The desired invariant is:

- One confirmed booking can cause at most one inventory restoration.
- A failed seat restoration must roll back the booking status change.
- A second concurrent cancellation must not restore inventory a second time.

The agent must explain the chosen SQL and concurrency behaviour before implementing it.

### 7.3 Adding seats

Add seats with an atomic increment, not a read-then-write sequence. Validate a positive whole number at the request boundary and retain database integrity constraints.

### 7.4 Event updates and deletion

- Enforce event-code uniqueness in the database and translate unique-constraint conflicts into a clear API conflict response.
- Do not allow updates to bypass validation.
- Confirm the deletion policy before coding. Prefer preserving booking history; deletion of an event with related bookings should not silently erase booking records.

### 7.5 Time handling

- Use the database/server time as the authoritative comparison for whether an event has started.
- Compare instants, not formatted date strings.
- Test boundary conditions around the event start time.
- The frontend must not be the authority for whether booking or cancellation is permitted.

---

## 8. API behaviour and conventions

### 8.1 General conventions

- Keep the required endpoint paths and methods from the assessment.
- Use consistent JSON response shapes and HTTP status codes.
- Use a consistent error shape, for example:

```json
{
  "error": {
    "code": "INSUFFICIENT_SEATS",
    "message": "Not enough seats are available."
  }
}
```

- Never return password hashes or secrets.
- Do not expose SQL, stack traces or internal exception details to clients in production.
- Validate path parameters, query parameters and request bodies.
- Use parameterised SQL for all database access.
- Document request and response examples for each endpoint.

### 8.2 Suggested status-code semantics

- `200` for successful reads and updates where a response is returned.
- `201` for successful registration, event creation and booking creation.
- `204` for a successful deletion with no response body, if that convention is selected consistently.
- `400` for malformed or invalid request data.
- `401` for missing or invalid authentication.
- `403` for authenticated users lacking permission.
- `404` for a resource that cannot be found or accessed under the chosen disclosure policy.
- `409` for conflicts such as duplicate event code, insufficient seats, already-cancelled booking or event deletion blocked by booking history.

The agent should propose the exact error/status mapping and get developer agreement before freezing the API contract. Avoid leaking whether another user's booking exists.

### 8.3 Search

Support the required filters:

- Name.
- Venue.
- Category.
- Start-date/time range.
- Minimum and maximum ticket price.

Use parameterised, composable filters. Validate ranges (for example, minimum must not exceed maximum). Define and document whether date and price bounds are inclusive. Sort upcoming events by start time. Add bounded pagination only if needed to keep list responses safe and manageable; do not build a complicated search engine.

---

## 9. Security and service hardening

Introduce these incrementally after core behaviour is correct:

- Hash passwords with Argon2id; never store plaintext passwords.
- Sign JWTs using a secret/key supplied through validated environment configuration.
- Set a documented token expiry. Do not hard-code secrets or commit `.env` files.
- Do not permit role assignment through public registration.
- Use authentication and admin-authorisation middleware.
- Configure CORS for explicit allowed origins, not unrestricted production access.
- Add security headers (for example, Helmet).
- Apply sensible request body size limits.
- Rate-limit authentication endpoints to reduce brute-force abuse.
- Avoid logging credentials, tokens, request bodies containing sensitive fields or secrets.
- Use least-privilege database credentials for the running application where practical.
- Handle graceful shutdown of the HTTP server and PostgreSQL pool.
- Validate required environment variables at startup and fail fast with a useful, non-secret error.

### Authentication transport decision

JWT storage and transport affect frontend security. Do not casually store long-lived access tokens in `localStorage`.

Before implementing frontend authentication, present the developer with the trade-offs between:

1. JWT in a secure, `HttpOnly`, `SameSite` cookie, with appropriate CSRF/origin protection and credentialed CORS; or
2. Bearer token held in memory, with a clearly explained session-persistence trade-off; or
3. A Next.js server-side/BFF approach, if the additional complexity is justified.

The developer must choose. Do not implement multiple competing authentication approaches.

---

## 10. Phased implementation plan

Work through the phases sequentially. Do not start frontend implementation while backend business rules and API behaviour are still unstable, except for lightweight design exploration that does not create production UI code.

### Phase 0 — Requirement clarification and repository setup

**Goals**
- Read this specification and the original assessment together.
- Identify ambiguities before coding.
- Create a brand-new repository dedicated to this assessment.
- Agree on the API contract, data model and first small implementation task.

**Decisions to discuss with the developer**
- Whether event codes are generated by the server or supplied by an admin.
- Whether event deletion is rejected when any booking history exists (recommended).
- Whether the initial admin is created by an environment-backed seed/bootstrap command (recommended).
- Exact event search boundary semantics and timezone display policy.
- JWT transport for the Next.js frontend.
- Whether any deployment target or custom domain is already available.

**Completion criteria**
- Fresh repository created; first commit timestamp is after receipt of the assessment.
- `.gitignore`, environment example and minimal project documentation exist.
- No old assessment code or copied repository code is reused.
- Scope and unresolved questions are recorded.

### Phase 1 — Backend foundation and database

**Goals**
- Establish the `pnpm` workspace and create `apps/api` as the first application.
- Configure strict TypeScript, linting, formatting and test commands.
- Establish PostgreSQL connectivity and a migration workflow.
- Implement application/server separation so the Express app can be tested without starting a network listener.
- Add central error handling and the minimal logging foundation needed by subsequent request tracing.

**TDD focus**
- Test validated environment configuration where practical.
- Test global error mapping.
- Verify migrations can create and roll back the initial schema in a dedicated test database.

**Completion criteria**
- The API runs from its monorepo workspace against a real PostgreSQL database.
- Migrations run reproducibly.
- Tests can run without using an in-memory database.
- No business feature is added without a failing test first.

### Phase 2 — Authentication and authorisation

**Goals**
- Implement registration and login.
- Hash and verify passwords.
- Issue and verify JWTs.
- Add authentication and role middleware.
- Ensure public registration always creates a regular user.
- Add a controlled way to create the initial admin.

**TDD focus**
- Successful registration and login.
- Duplicate email rejection.
- Invalid credentials.
- Missing, malformed and expired token behaviour.
- Regular user denied admin-only actions.
- Public registration cannot self-assign admin.
- Password hashes and tokens are never returned in API responses.

**Completion criteria**
- Required auth endpoints work.
- Protected routes reject unauthenticated requests.
- Admin-only operations can be distinguished from ordinary authenticated operations.
- Security decisions are documented.

### Phase 3 — Event management and discovery API

**Goals**
- Create, list and search events.
- Update and delete events with admin authorisation.
- Add seats to an event.
- Enforce event-code uniqueness and event-field validation.

**TDD focus**
- Admin can create; regular user cannot.
- Duplicate event code is rejected on create and update.
- Upcoming-event list excludes events that have started.
- Search filters work individually and in combination.
- Invalid date and price ranges are rejected.
- Only admin can update, delete or add seats.
- Seat addition is atomic and rejects invalid quantities.
- Event deletion follows the agreed booking-history policy.

**Completion criteria**
- All required event endpoints work.
- API documentation describes filters, validation and response behaviour.
- Database constraints are covered by integration tests where relevant.

### Phase 4 — Booking, cancellation and concurrency correctness

**This phase is the highest-priority backend engineering work.**

**Goals**
- Implement booking with a conditional seat decrement and booking insert in one transaction.
- Capture the ticket price at booking time.
- Implement cancellation with a conditional `confirmed` to `cancelled` transition and seat restoration in one transaction.
- Ensure a user cannot cancel another user's booking.
- Ensure booking/cancellation are rejected after the event starts.

**TDD focus**

Normal booking cases:
- Valid booking creates a confirmed record and decrements available seats.
- Ticket count of zero, negative, fractional or malformed value is rejected.
- Insufficient seats causes no inventory change and no booking record.
- Past/started event cannot be booked.
- Booking total uses the price at booking time.
- A later event price update does not change an existing booking total.

Normal cancellation cases:
- Owner can cancel before event start.
- Cancellation restores exactly the number of booked seats.
- Another user cannot cancel the booking.
- Already-cancelled booking cannot be cancelled again.
- Booking cannot be cancelled after the event starts.
- If any part of cancellation fails, both booking status and inventory remain unchanged.

Concurrency tests using **real PostgreSQL**:

1. **Concurrent booking:** Create an event with 10 available seats. Launch 100 simultaneous requests to book one seat each. Exactly 10 bookings must succeed; the remaining requests must fail cleanly; final available seats must be zero; exactly 10 confirmed tickets must exist.
2. **Concurrent over-sized booking:** Create an event with fewer seats than the combined concurrent requests. Confirm successful ticket quantity never exceeds initial inventory and inventory never becomes negative.
3. **Concurrent cancellation:** Create one confirmed booking. Send multiple cancellation requests for that same booking concurrently. Exactly one cancellation may perform the state transition and restore inventory. Final status is `cancelled`; seats are restored exactly once.
4. **Transaction rollback:** Cause booking creation to fail after the inventory update (using a controlled test seam or database constraint violation). Verify the transaction restores the original available-seat count and no partial booking remains.
5. **Isolation:** Ensure concurrency tests use unique fixtures or an isolated database state and do not depend on execution order.

Do not rely on mocked repositories for concurrency tests. Do not use arbitrary sleeps as the primary synchronisation mechanism. Use coordinated concurrent requests/barriers where possible, and verify database state after all requests settle.

**Completion criteria**
- All required booking and cancellation cases pass.
- The concurrency tests run against PostgreSQL and are repeatable.
- No overselling, double cancellation or partial transaction state is observed.
- The developer can explain the SQL conditions and transaction boundaries.

### Phase 5 — Backend logging, CI and reproducible local setup

Only after the core workflows and their tests are correct.

**Goals**
- Complete structured application/request logging with request IDs.
- Add graceful shutdown and production-safe error handling.
- Add Docker Compose for reproducible local development and integration testing.
- Add GitHub Actions CI.
- Add API documentation and an example environment file.

**Logging**
- Use structured logs with level, timestamp, request ID, HTTP method, route template (not raw URL), response status and duration.
- Log useful application outcomes where appropriate, without logging secrets or sensitive data.
- Do not log passwords, JWTs, authorisation headers, sensitive request bodies or connection strings.
- Avoid logging every SQL statement or producing noisy per-function logs.
- Ensure errors include the request ID so a failed request can be traced across the request lifecycle.
- Use a consistent logger instance and child/context loggers where they improve traceability; do not build a custom logging framework.

**Docker Compose**
- Introduce Compose now, rather than complicating the first backend implementation.
- At minimum, provide a reproducible PostgreSQL service and the necessary environment configuration for local development and database-backed tests.
- Keep production deployment configuration separate from local development configuration.
- The root README must document the exact startup, migration, test and shutdown commands.

**CI**
- Run lint, type-check, unit tests, database-backed integration tests and production builds.
- CI must use a real PostgreSQL service/container for persistence and concurrency tests.
- Keep the workflow understandable; do not add a CI matrix or extra automation without a clear need.

**Completion criteria**
- A fresh clone can install workspace dependencies and start the local database using documented commands.
- API and frontend workspaces can be run and tested independently, with root scripts for common tasks.
- CI runs automatically and reports failures accurately.
- Logs allow a reviewer to trace a request by request ID without exposing sensitive information.
- Database-backed and concurrency tests run against PostgreSQL in CI.

### Phase 6 — Frontend design direction and foundation

Do not begin with generic dashboard templates. Establish a distinctive visual direction first.

**Design objective**
Create a polished event-discovery and ticket-booking product—not a generic CRUD admin panel. The interface should feel considered, editorial and trustworthy, with strong typography, spacing, hierarchy and restrained visual details.

The developer should approve a small visual direction before the agent creates the full interface. Present a few concrete references or options only when useful; do not overwhelm the developer with mood boards or arbitrary design systems.

**Proposed visual principles**
- Clear visual hierarchy and excellent typography.
- A restrained colour palette with one deliberate accent.
- Strong event-card composition and consistent image treatment.
- Intentional whitespace, alignment and spacing rhythm.
- Subtle motion only when it communicates state or improves feedback.
- Consistent component states: default, hover, focus, active, disabled, loading and error.
- Responsive layouts that are designed for mobile, not merely compressed desktop layouts.
- Accessibility as a design requirement, not a final patch.

**Foundation**
- Create `apps/web` as the Next.js application within the existing workspace, using TypeScript and Tailwind.
- Create `packages/contracts` only when the first API contract is ready to be shared between the apps.
- Configure shadcn/ui and install only components that are needed.
- Define a small set of design tokens for colour, typography, spacing, radius, shadows and motion.
- Build the application shell, navigation and shared layout.
- Implement a small typed API client and centralise API error handling.

**Completion criteria**
- Visual direction is agreed before the main pages are implemented.
- Shared UI primitives are consistent but not over-abstracted.
- Backend communication is typed and centralised.
- Shared API contracts live in `packages/contracts`; backend implementation details are not imported by the frontend.

### Phase 7 — Frontend authentication and event discovery

**Goals**
- Registration and login screens.
- Authenticated application shell.
- Upcoming event listing.
- Search and filters for required fields.
- Event details or a focused booking panel.
- Loading, empty, error and retry states.

**UX expectations**
- Search/filter state should be shareable through URL query parameters where practical.
- Filters must be understandable and easy to clear.
- Event dates and timezone must be unambiguous.
- Price and availability must be legible.
- Handle expired sessions and API failures gracefully.
- Do not make availability or booking confirmation optimistic: show success only after the backend confirms the transaction.

**Testing**
- Component tests for key interactions and states.
- End-to-end tests for registration/login and event discovery.
- Keyboard navigation and accessible labels.

### Phase 8 — Frontend booking, personal bookings and admin workflows

**Goals**
- Ticket quantity selector.
- Booking confirmation and success/error feedback.
- Sold-out and started-event states.
- Personal bookings page.
- Cancellation with a confirmation step and clear result.
- Admin create/update/delete event forms.
- Admin add-seats workflow.

**UX expectations**
- Disable booking for sold-out or started events, as the assessment requires.
- Still handle a booking conflict from the backend because availability can change after the page loads.
- Prevent accidental duplicate clicks while a request is in progress, without treating the disabled button as a correctness guarantee.
- Clearly distinguish confirmed and cancelled bookings.
- Explain why an action is unavailable where that helps the user.
- Show destructive-action confirmation for event deletion and cancellation where appropriate.
- Admin controls must not be visible or actionable to ordinary users; backend authorisation remains the security boundary.

**Testing**
- Booking flow from event view to confirmed booking.
- Insufficient-inventory response shown clearly.
- Cancellation flow and repeated-cancellation response.
- Admin-only UI states, plus backend permission tests.
- Form validation and API error states.

### Phase 9 — End-to-end quality, accessibility and visual polish

**Goals**
- Run complete user journeys against the integrated application.
- Test critical responsive breakpoints.
- Review accessibility and interaction states.
- Fix visual inconsistencies and rough edges.
- Verify frontend behaviour when the API is slow, unavailable or returns conflicts.

**Visual quality checklist**
- Consistent typography scale and line lengths.
- Consistent spacing, alignment, radii and borders.
- High-quality responsive event cards and forms.
- No layout shift when loading data.
- Useful skeletons or progress indicators for slower operations.
- Useful empty states, not blank screens.
- Toasts or inline messages used consistently and sparingly.
- Clear focus indicators and keyboard operation.
- Correct contrast and semantic headings/labels.
- Reduced-motion preference respected.
- No dead buttons, placeholder links or fake data in the final experience.

Do not add decorative complexity that harms clarity or performance.

### Phase 10 — Release, documentation and submission

**README must include**
- Project overview and core capabilities.
- Architecture explanation and diagram.
- Technology stack and reasons for significant choices.
- Setup instructions for backend, frontend and PostgreSQL.
- Environment variable reference (names and purpose, never actual secrets).
- Migration, seed and run commands.
- Test commands and a test report with actual observed results.
- Concurrency test explanation and results.
- API documentation link or endpoint examples.
- Screenshots of the finished application.
- Deployment link if completed.
- A section titled exactly **My AI Usage**, including tools used, tasks they helped with and an honest reflection on impact and limitations.

**Submission checks**
- New repository and correct first-commit date.
- Every AI-assisted commit has the correct co-author trailer.
- `prompts/` contains complete, unedited history from every AI tool/session used for this assessment, subject only to permitted redaction.
- Test report reflects tests actually run.
- Screenshots reflect the submitted build.
- No secrets, local credentials, database dumps or personal information are accidentally committed.
- Verify the public repository or Git bundle before submission.

---

## 11. Test strategy

Use different levels of tests for different risks. Do not chase a coverage percentage at the expense of meaningful assertions.

### Unit tests

Use for isolated logic that does not require PostgreSQL or HTTP, such as pure validation helpers, password policy helpers or formatting/price calculations.

Do not mock every dependency by default. A test that only verifies that one mock called another is usually weak evidence of behaviour.

### API and database integration tests

Use Supertest against the Express app and a dedicated real PostgreSQL test database. Cover:

- Authentication and permissions.
- Validation and status codes.
- Event persistence and search filters.
- Database constraints.
- Booking and cancellation transactions.
- Rollback behaviour.

Never run tests against production data. Keep test fixtures isolated and clean them deterministically.

### Concurrency tests

Concurrency guarantees must be verified against PostgreSQL, not inferred from unit tests. Run enough simultaneous operations to exercise contention and assert final database state—not merely response codes.

### End-to-end tests

Use Playwright for a small number of high-value journeys:

- Register/login.
- Browse and search events.
- Book tickets.
- View personal bookings.
- Cancel a permitted booking.
- Admin creates an event and adds seats.

Keep tests deterministic. Seed known data and avoid relying on external services.

---

## 12. Code quality standards

- TypeScript strict mode enabled.
- No unexplained `any`, `@ts-ignore` or broad `eslint-disable` directives.
- Explicit names for domain operations (`bookTickets`, `cancelBooking`, `addSeats`).
- Small functions with one clear responsibility.
- Avoid boolean parameters when they make a function call ambiguous.
- Avoid deeply nested conditionals; use early returns when they improve clarity.
- Keep HTTP, business logic and SQL concerns in their respective layers.
- Keep database transactions visible and easy to audit.
- Use exact integer money representation; never use binary floating-point for monetary calculations.
- Use UTC/timezone-aware instants consistently.
- Handle errors deliberately; do not swallow exceptions.
- Keep structured request logging for traceability, but do not implement metrics or health-check endpoints for this assessment.
- Avoid over-engineering: no microservices, event buses, caching layer, CQRS, elaborate domain framework or generic repository framework unless a demonstrated requirement justifies it.
- Do not add Redis, Kafka, metrics collection, metrics endpoints, health-check endpoints or other infrastructure not required by this assessment.
- Keep this as a monorepo with `apps/api`, `apps/web` and only shared packages that have a concrete reuse case.

---

## 13. Explicitly out of scope unless the developer approves

Do not implement these merely because they are common in production systems:

- Payment gateway or real payment processing.
- Email/SMS notifications.
- Seat maps or choosing individual seat numbers.
- Waitlists.
- Refund workflows.
- Coupons or discount engines.
- Recurring events.
- Multiple venues with separate inventory services.
- Microservices or distributed event-driven architecture.
- Redis or other cache.
- Kafka or message queues.
- Refresh-token rotation or multi-device session management unless the chosen auth design requires it.
- Complex analytics dashboards.

The assessment is about building a correct event booking system. Avoid expanding it into a ticketing business platform.

---

## 14. Definition of done

A feature is not done merely because it works in the happy path.

A feature is done when:

- Its behaviour was discussed and understood.
- Tests were written first and observed failing.
- The minimum implementation passes those tests.
- Relevant refactoring was completed without behaviour changes.
- Validation, permissions and failure cases are covered.
- Database invariants and transactions are correct where relevant.
- Logs do not expose sensitive data.
- The API/UI gives a clear result to the user.
- The code is readable and has no unnecessary abstraction.
- Tests and relevant checks were actually run.
- The developer can explain the implementation and its trade-offs.
- The Git history accurately reflects AI assistance.

**Final quality bar:** A reviewer should be able to clone the repository, run the documented commands, understand the architecture quickly, inspect a meaningful TDD commit history, verify the concurrency tests and use a frontend that feels deliberate and complete.

---

## 15. First instruction to the AI agent

Do not generate the project or write application code immediately.

Start by:

1. Reading this specification and the original assessment.
2. Summarising the mandatory scope and identifying any contradictions or unresolved decisions.
3. Asking the developer to settle the first unresolved architectural/business decision, one at a time.
4. Proposing the smallest first backend task that can be implemented with TDD.
5. Waiting for the developer's agreement before making code changes.

The developer must understand and own the decisions. The agent's success is measured not by the volume of code it produces, but by how effectively it helps the developer build and explain a correct, maintainable system.
