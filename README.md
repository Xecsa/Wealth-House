# Wealth House

Static home page for Wealth House, hosted on GitHub Pages. No build step: edit the files and push.

- `index.html`: page markup
- `styles.css`: brand styles (navy #192A54 / #1E2640, off-white #F5F5F5, Cormorant Garamond + Inter). Only WhatsApp uses a strong colour (#0F7A40).
- `script.js`: header, search (Buy / Rent / Off-plan with budgets per mode), last-search chip, featured filter, saved homes, reviews arrows, YouTube on click, and the contact form, which opens WhatsApp with the message filled in.

## Home page structure (2026 redesign)

1. Header: Buy, Rent, Sell, Mortgage, About, plus Call and WhatsApp.
2. Hero with search in the first screen, popular searches and the visitor's last search.
3. Trust strip: licensed brokerage, one named agent, WhatsApp reply hours, buying from abroad.
4. Featured homes: price first, status as word plus icon, save button, sale / rent filter.
5. Areas: Dubai Hills, Downtown, Dubai Marina, Palm Jumeirah.
6. Why Wealth House: mission and three promises.
7. Client reviews, property tour videos.
8. Contact: WhatsApp, call, or a short form handed to WhatsApp (never the email app).

Clicks on elements with `data-track` and key actions (search, save, filter, video, lead) are pushed to `window.dataLayer` for analytics.

## To confirm before launch

- WhatsApp reply hours (shown as 9 am to 9 pm Dubai time).
- Area tiles link to Buy / Rent until area guide pages exist; area photos are from Unsplash.
