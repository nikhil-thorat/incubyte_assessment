# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People looking for upcoming events who want to choose an experience and book tickets. Administrators manage events and seat inventory.

## Product Purpose

A community-first event ticket booking experience: help people discover shared interests, meet through events, book available seats, and manage their personal bookings. Success means users find an event that fits them, can clearly see its details and availability, and understand the status of their booking.

## Capabilities and Constraints

- Registration and login use email and password.
- The backend sets an HttpOnly authentication cookie; browser requests must include credentials.
- Authenticated users can browse upcoming events and filter by name, venue, category, date range, and ticket price. Event booking, personal bookings, and administrator event management remain planned capabilities.
- The event routes require an authenticated session; signed-out visitors receive a sign-in path.
- Event listings are supplied by the API and currently have no popularity ranking or event-specific photography. Featured sections use upcoming events in API order; community photography communicates the product purpose and does not stand in for event images.
- The product name and any brand assets are undecided.

## Evidence on Hand

- The API and assessment requirements are documented in the root `spec.md`.
- Event listings and availability come from the API. No testimonials, customer logos, or event photography assets are supplied. Public-facing content must not imply otherwise.

## Product Principles

- Make finding and booking events straightforward.
- Show clear outcomes and recovery steps when an action fails.
- Keep event availability and booking information truthful.
- Make the experience work across screen sizes and input methods.
