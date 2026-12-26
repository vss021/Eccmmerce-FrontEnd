# ShopSphere front-end: start here

One React app with three areas. Which area you use depends on your **role**.

| Area | URL | Who | Routes file | Pages folder |
|---|---|---|---|---|
| Shop | `/` | everyone; `/account` and `/checkout` need sign-in | `src/routes/storefront.jsx` | `src/pages/`, `pages/account/`, `pages/auth/`, `pages/static/` |
| Seller hub | `/seller` | `seller`, `admin` | `src/routes/seller.jsx` | `src/pages/seller/` |
| Admin console | `/admin` | `admin` | `src/routes/admin.jsx` | `src/pages/admin/` |

More detail:

- [Login and roles](login-and-roles.md)
- [Run it locally, and fix login problems](run-locally.md)

## How a page appears

```
URL → src/App.jsx → src/routes/<area>.jsx → guard (may I see this?) → layout → page
                                                                                  │
                                              src/api/*.js  ←  page calls a hook ─┘
                                                    │
                                              src/api/base.js → /api/v1/... → back-end
```

Example, `/admin/users`:

1. `src/routes/admin.jsx` matches the URL.
2. `RequireRole` checks that the user is an admin.
3. `DashboardLayout` draws the sidebar and header.
4. `src/pages/admin/Users.jsx` calls `useAdminUsersQuery()`, defined in `src/api/admin.js`.
5. `src/api/base.js` sends the request.

## Folders

```
src/
  main.jsx       starts the app
  App.jsx        joins the three route files
  routes/        URLs, guards.jsx (who may enter), roles.js (all role rules)
  api/           every back-end call; base.js handles cookies, CSRF and token refresh
  features/      useAuth, cart and wishlist hooks, and the guest cart
  components/    layouts and shared UI
  pages/         one file per screen
  lib/           money/date formatting, SEO
  i18n/          English and Hindi text
```

## Where do I change…?

| I want to… | Go to |
|---|---|
| Add a page | create it in `src/pages/<area>/`, then add one line to `src/routes/<area>.jsx` |
| Change where a role lands after login | `homeFor` in `src/routes/roles.js` |
| Get the current user in a component | `const { user, isAdmin, isSeller } = useAuth()` from `src/features/hooks.js` |
| Call a new API endpoint | the matching file in `src/api/` |
| Change the seller or admin sidebar | `SELLER_NAV` / `ADMIN_NAV` in `src/components/layout/DashboardLayout.jsx` |

Prices are whole numbers in **paise** everywhere (₹499 = `49900`). Use `money()` from `src/lib/format.js` to show them.
