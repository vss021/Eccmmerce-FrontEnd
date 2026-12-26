# ShopSphere Web

React storefront, seller hub and admin console for the ShopSphere marketplace.
React 19 · React Router 7 · Redux Toolkit + RTK Query · Tailwind CSS 4 · Vite 8 · PWA.

**New here? Read [docs/](docs/README.md)**: how the app fits together, login and roles, and fixing login problems.

## Quick start

```bash
cp .env.example .env
npm install
npm run dev            # http://localhost:5173, proxies /api to VITE_PROXY_TARGET (default http://localhost:4000)
```

The API must be running (see `../back-end`), and `VITE_PROXY_TARGET` must match its `PORT`. Seeded logins use the password `Passw0rd!`: `buyer@`, `seller@` and `admin@shopsphere.dev`.

| Script | |
|---|---|
| `npm run dev` / `build` / `preview` | Vite |
| `npm run lint` | ESLint (flat config) |
| `npm test` | Unit tests (Vitest + jsdom) |
| `npm run test:e2e` | Playwright against the real API (start the API on :4100 with `PAYMENT_PROVIDER=mock` and seed it first). Uses the installed Edge locally; CI uses Chromium |

## Structure

```
src/
  api/          RTK Query: base (CSRF + silent token refresh), auth, catalog, shop, seller, admin
  app/store.js  Redux store (API cache + guest cart persisted in localStorage)
  features/     guest cart slice, hooks (useAuth, useAddToCart, useWishlist, useCartCount)
  components/   ui kit, layout (storefront shell, dashboard shell), product cards, charts, assistant
  pages/        storefront, auth, account/*, seller/*, admin/*, static policy pages
  routes/       storefront, seller and admin routes; guards; roles.js (every role rule)
  lib/          formatting (money is always integer paise), SEO (<Seo/> + JSON-LD)
  i18n/         English / Hindi UI strings
```

## Notes

- **Same-origin API.** In production, serve the SPA and proxy `/api` on the same origin (`nginx.conf` does this) so auth cookies stay first-party. To use a separate API origin, set `VITE_API_URL` and configure the API's `CORS_ORIGINS` / `COOKIE_SAMESITE`.
- **Payments.** With `PAYMENT_PROVIDER=razorpay`, checkout loads Razorpay Checkout. With `mock` (development only), a test-gateway dialog lets you simulate success or failure.
- **SEO.** Each page sets its title, description, canonical URL, Open Graph tags and JSON-LD (Product, Breadcrumb, Organization). `robots.txt` is in `public/` and the sitemap is served by the API at `/sitemap.xml`. This is a client-rendered SPA; for best product-page indexing, consider server-side rendering of the storefront (see the roadmap).
- **PWA.** The app is installable. The service worker precaches the app shell and serves catalog data network-first.
- **Docker.** `docker build -t shopsphere-web .` builds an nginx image with security headers and a CSP that allows Razorpay and Cloudinary.
