# Login and roles

## The three roles

Each user has exactly one role, stored in the `role` field of the `users` collection.

| Role | Lands on after login | Can open | How to get it |
|---|---|---|---|
| `user` | `/` | shop, `/account`, `/checkout` | sign up |
| `seller` | `/seller` | everything a user can, plus `/seller` | apply at `/sell`, then an admin approves it in `/admin/sellers` |
| `admin` | `/admin` | everything | `npm run create-admin` in the back-end, or another admin changes the role in `/admin/users` |

- All front-end role rules are in `src/routes/roles.js`. The guards that use them are in `src/routes/guards.jsx`.
- The front-end only hides pages. The real protection is in the back-end (`src/middlewares/auth.js`), which checks the role on every request.
- A seller whose application isn't approved (or is suspended) sees a status message instead of the seller pages.

### Guards

| Guard | Guest | Signed in |
|---|---|---|
| `RequireAuth` | goes to `/sign-in?next=<page>` | allowed |
| `RequireRole` | goes to `/sign-in?next=<page>` | allowed with the right role, otherwise `/forbidden` |
| `GuestOnly` (sign-in, sign-up) | allowed | sent to `next`, or their role's landing page |

## Sign up

```
/sign-up → account created as "pending" → 6-digit code sent by email
         → /verify-email → code correct → account "active" and signed in
```

## Sign in

```
/sign-in → POST /api/v1/auth/login
   ├─ correct            → go to ?next, or the role's landing page
   ├─ email not verified → new code sent → /verify-email
   ├─ wrong password     → error on the page; 5 wrong tries lock the account for 15 minutes
   └─ banned             → "Account suspended"
```

## Staying signed in

The back-end sets two cookies that JavaScript cannot read:

| Cookie | Lasts | Purpose |
|---|---|---|
| `at` (access) | 15 minutes | sent with every request |
| `rt` (refresh) | 30 days | gets a new `at` |

When `at` expires, `src/api/base.js` calls `/auth/refresh` once and repeats the request, so the user notices nothing. If the refresh is rejected, the user is signed out.

"Who is signed in?" is always answered by `GET /auth/me`, through `useAuth()`. The user is not stored in localStorage. Two related keys are: `ss_session` (only a hint that a refresh is worth trying) and `ss_guest_cart` (a guest's cart, merged into their account at sign-in).

Known gap: Google sign-in (currently switched off) returns to `/` for every role.
