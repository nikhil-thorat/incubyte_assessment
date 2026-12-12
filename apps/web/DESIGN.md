# Visual system

The interface is an event noticeboard assembled from ticket-print references: direct type, perforation details, and a short set of strong colors. It uses the actual event data as its visual material; it does not depend on generic nightlife photography.

## Palette

- Cool paper `#E9EEF3` for page ground.
- Ink `#1E2238` for high-priority text and date stamps.
- Cobalt `#3D4EC7` for primary actions and navigation state.
- Poppy `#F0644D` for the ticket mark and important status.
- Soft green `#D8E4D2` for search controls and supporting surfaces.

## Typography

- Bricolage Grotesque for display text and event names.
- IBM Plex Sans for navigation, controls, and body text.
- IBM Plex Mono only for measured values such as event times and prices.
- Font files are self-hosted in `app/fonts` under the SIL Open Font License.

## Layout and interaction

- The landing page uses a large, left-aligned message and a ticket graphic made from real ticket geometry.
- Event browsing uses a compact filter bar and a chronological list. Date, event, venue, availability, and price remain easy to scan without nested cards.
- Authentication stays focused on the form and makes event browsing the next action after success.
- Use actual API inventory and clear loading, empty, error, and signed-out states. Never fill missing event data with examples.
- Keep visible keyboard focus and honor reduced-motion preferences.
