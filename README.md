# Wealth House

Static home page for Wealth House, hosted on GitHub Pages. No build step: edit the files and push.

- `index.html`: page markup
- `styles.css`: brand styles (navy #192A54 / #1E2640, off-white #F5F5F5, Cormorant Garamond + Inter). Only WhatsApp uses a strong colour (#0F7A40).
- `script.js`: header, search (Buy / Rent / Off-plan with budgets per mode), last-search chip, featured filter, saved homes, reviews arrows, YouTube on click, and the contact form, which opens WhatsApp with the message filled in.

## Home page structure (2026 redesign)

1. Header: Buy, Rent, Sell, Mortgage, About, plus Call and WhatsApp.
2. Hero with search in the first screen, popular searches, the visitor's last search and recently viewed homes.
3. Trust strip: licensed brokerage, one named agent, WhatsApp reply hours, buying from abroad.
4. Featured homes: price first, status as word plus icon, save button, sale / rent filter.
5. Areas: Dubai Hills, Downtown, Dubai Marina, Palm Jumeirah.
6. Why Wealth House: mission and three promises.
7. Client reviews, property tour videos.
8. Contact: WhatsApp, call, or a short form handed to WhatsApp (never the email app).

## Look and motion (v2)

- Inset, rounded hero frame; the search panel (Buy / Rent / Off-plan segmented toggle) overlaps its bottom edge. Headings pair upright Inter with an italic Cormorant accent.
- Floating rounded header after scrolling; it hides on scroll down and returns on scroll up or keyboard focus.
- Sections and cards fade and slide up as they enter the view (IntersectionObserver, small stagger), the hero photo has a soft parallax, the mission statement lights up word by word, the featured-homes filter has a sliding thumb, cards ease back in and a live "Showing N homes" count is announced.
- Motion uses transform and opacity only. Nothing is hidden unless `script.js` has added `.reveal-on` to `<html>`, and all of it is off under `prefers-reduced-motion`.

Clicks on elements with `data-track` and key actions (search, save, filter, video, lead) are pushed to `window.dataLayer` for analytics.

## To confirm before launch

Left off the page until the client confirms them (no invented facts):
- RERA ORN / agency licence number, office address and opening hours in Dubai time (footer, trust strip).
- WhatsApp reply hours or a reply-time target; whether video viewings are offered; "one agent from first message to keys".
- DLD permit number / Madmoun QR and "updated" date for each featured home, and missing sizes (Farm Gardens x2, Palm Jebel Ali plot).
- Whether the Buy / Rent pages read `location`, `type`, `price`, `status` query parameters (search, chips and area tiles send them).
- The privacy policy URL (current link looks malformed), the source of the reviews (e.g. Google) and titles for the two YouTube tours.
- A form endpoint if enquiries should also send in place, not only by WhatsApp hand-off.
- Area photos are from Unsplash; replace with the client's own.
