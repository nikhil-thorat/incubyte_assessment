# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: software engineers, designers, and other tech practitioners who want to discover and book tickets for offline tech conferences, meetups, workshops, and hackathons near them.

Secondary: event admins who create and maintain event inventory (name, venue, category, schedule, price, seats) for the same product.

## Product Purpose

Event++ is an event ticket booking application focused on offline tech gatherings. Attendees register or sign in, browse and filter upcoming events, book tickets, and manage their bookings (including cancellation when rules allow). Admins manage the event catalog. Success means a reviewer can complete those journeys on a polished, accessible frontend against a correct API.

## Positioning

Generic event APIs become a tech-conference booking product through Event++: copy, categories, discovery UX, and visual identity speak to builders attending talks and workshops in person—not generic “community hangouts.”

## Operating Context

- Next.js web app talking to an Express + PostgreSQL API over HTTP with an HttpOnly auth cookie.
- Assessment demo / local development: register, explore, book, cancel; admin seed account for catalog management.
- Prices displayed in INR; event times shown with clear timezone-aware formatting.
- No payment gateway: booking reserves seats and records a confirmed booking.

## Capabilities and Constraints

Confirmed capabilities:
- Register and login (JWT in HttpOnly cookie); logout; session via `/api/auth/me`.
- List upcoming events; search/filter by name, venue, category, date range, price range.
- Book a positive whole number of tickets; booking disabled UI when sold out or started (API enforces truth).
- List personal bookings; cancel before event start when still confirmed.
- Admin: create, update, delete events; add seats (hidden from non-admins; API enforces role).

Constraints / out of scope:
- No payments, seat maps, waitlists, email/SMS, coupons, or refunds.
- Do not invent testimonials, customer logos, attendance stats, or press claims.
- Event category is free-text on the API; the UI may suggest tech-forward defaults (Conference, Meetup, Workshop, Hackathon, etc.).

## Brand Commitments

- Product name: **Event++**
- Voice: clear, confident, builder-facing; active verbs; no hype filler.
- Focus: offline tech conferences and related tech gatherings.

## Evidence on Hand

- Working backend and API docs at repo `docs/api.md`.
- Existing Next.js scaffold and community-oriented UI (visual anti-reference for redesign).
- No real customer testimonials, press, or production traffic to cite. Do not fabricate them.

## Product Principles

1. Attendee booking clarity beats decorative complexity.
2. Tech-conference vernacular over generic social-event language.
3. Backend remains the authority for seats, timing, and permissions.
4. Assessment honesty: show what the system does; never invent social proof.
5. Accessibility and responsive layouts are part of craft, not polish-later.

## Accessibility & Inclusion

Meet a practical WCAG-oriented bar for contrast, keyboard focus, semantic headings/labels, and `prefers-reduced-motion`. No product-specific assistive technology requirements beyond that were established.
