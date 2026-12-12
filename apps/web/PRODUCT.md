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
- Event discovery, booking, personal bookings, and administrator event management are planned capabilities. This implementation slice covers the public landing page and authentication only.
- The product name and any brand assets are undecided.

## Evidence on Hand

- The API and assessment requirements are documented in the root `spec.md`.
- No real event listings, testimonials, customer logos, or photography assets are supplied. Public-facing content must not imply otherwise. Current editorial photography is illustrative and loaded from Unsplash.

## Product Principles

- Make finding and booking events straightforward.
- Show clear outcomes and recovery steps when an action fails.
- Keep event availability and booking information truthful.
- Make the experience work across screen sizes and input methods.
