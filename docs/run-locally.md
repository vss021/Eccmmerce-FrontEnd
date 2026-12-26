# Run it locally

Use two terminals. MongoDB must be running.

```bash
cd back-end  && npm run dev     # API
cd front-end && npm run dev     # http://localhost:5173
```

The browser only talks to port 5173. Vite forwards `/api` to the back-end, so these two values **must match**:

| File | Setting | Current value |
|---|---|---|
| `back-end/.env` | `PORT` | `4001` |
| `front-end/.env` | `VITE_PROXY_TARGET` | `http://localhost:4001` |

If neither is set, both default to 4000.

## Demo accounts

These exist only in a database filled by the seed script. Password for all: `Passw0rd!`

| Role | Email |
|---|---|
| user | `buyer@shopsphere.dev` |
| seller | `seller@shopsphere.dev`, `seller2@shopsphere.dev` |
| admin | `admin@shopsphere.dev` |

To use them, keep the demo data in its own database. Add this line to `back-end/.env` (it overrides `MOGO_URL`):

```
MONGO_URI=mongodb://127.0.0.1:27017/shopsphere_demo
```

Then run `npm run seed` in `back-end` and restart the API. Remove the line to go back to your own data.

**Careful:** `npm run seed -- --reset` deletes everything in whichever database `.env` points to.

## Accounts from the old version (v1)

The old app had a `moderator` role; it is now `seller`. Old accounts may also still be `pending`. To convert them, back up the database, then in `back-end`:

```bash
npm run migrate:legacy -- --dry-run    # only shows what would change
npm run migrate:legacy                 # does it
```

To make yourself an admin (this also sets the password and marks the email as verified):

```bash
npm run create-admin -- you@example.com "YourPassw0rd" "Your Name"
```

## Login problems

| What you see | Cause | Fix |
|---|---|---|
| "Can't reach the server" | back-end not running, or the ports differ | start it; compare the two settings above and restart `npm run dev` |
| "Invalid email or password" with a demo account | that account isn't in this database | see *Demo accounts* |
| Sent to "Verify your email" | account is still `pending` | enter the emailed code; no email means the `SMTP_*` settings are wrong |
| "Account temporarily locked" | 5 wrong passwords | wait 15 minutes or reset the password |
| "Too many requests" | over 20 sign-in, sign-up or password-reset attempts in 15 minutes | wait, or restart the back-end |
| "You don't have access to this page" | your role doesn't allow it | see [Login and roles](login-and-roles.md) |

## Checks

```bash
npm run lint
npm test
npm run test:e2e     # needs a seeded API on port 4100, see playwright.config.js
```

On Windows, if `npm test` fails with `Cannot read properties of undefined (reading 'config')`, the terminal is in `d:\...` with a small **d**. Run `cd D:\Projects\ecommerce\front-end` (capital D) and try again.
