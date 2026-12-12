# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People looking for upcoming events who want to choose an experience and book tickets. Administrators manage events and seat inventory.

## Product Purpose

An event ticket booking system for discovering upcoming events, booking available seats, and managing personal bookings. Success means users can find an event, book the requested number of tickets, and understand the status of their booking.

## Capabilities and Constraints

- Registration and login use email and password.
- The backend sets an HttpOnly authentication cookie; browser requests must include credentials.
- Authenticated users can browse upcoming events and filter by name, venue, category, date range, and ticket price. Event booking, personal bookings, and administrator event management remain planned capabilities.
- The event routes require an authenticated session; signed-out visitors receive a sign-in path.
- The product name and any brand assets are undecided.

## Evidence on Hand

- The API and assessment requirements are documented in the root `spec.md`.
- Event listings and availability come from the API. No testimonials, customer logos, or event photography assets are supplied. Public-facing content must not imply otherwise.

## Product Principles

- Make finding and booking events straightforward.
- Show clear outcomes and recovery steps when an action fails.
- Keep event availability and booking information truthful.
- Make the experience work across screen sizes and input methods.
