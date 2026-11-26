# TripKaro — Flight & Hotel Booking

TripKaro is a student-built travel booking application for searching domestic flights and hotels, managing reservations, and handling travel support and administration. The interface follows the supplied **TripKaro HTML design reference**: navy gradient navigation, orange TripKaro wordmark, blue booking actions, light slate surfaces, rounded cards, and responsive layouts.

> **Demo only:** all flights, hotels, inventory, and payments are simulated. Do not enter real personal, banking, UPI, or payment details.

## Features

- Customer registration, sign-in, sign-out, role-aware admin access, and account deletion
- Flight search across Indian city routes with date, traveller, airline, stops, price, departure-time, and sorting filters
- Hotel search with city, dates, rooms, guests, amenities, rating, and price filters
- Wishlist and shareable flight/hotel links
- Traveller profiles and saved payment preferences
- Server-calculated fare quotes, coupons, seat selection, GST, and convenience fees
- Simulated UPI / net-banking payment flow and eligible hotel pay-at-hotel option
- Booking confirmation, PNR/e-ticket or hotel voucher, My Trips, web check-in, cancellation, and refund preview
- Customer complaints and administrator replies
- Admin inventory management for flights and hotels, fare/status changes, booking completion, and complaint resolution

## Tech stack

- Node.js (no external runtime dependencies)
- Vanilla HTML, CSS, and JavaScript
- Node HTTP server for local development
- Vercel serverless API entry point
- JSON-file persistence locally and `/tmp` persistence on Vercel

## Run locally

Requires Node.js 20 or newer.

```bash
npm start
```

Open <http://127.0.0.1:8080>. Run tests with `npm test`.

## Demo administrator

- Username: `admin`
- Password: `admin123`

Set `ADMIN_PASSWORD` in the environment to override the seeded administrator password. Use only demo credentials and test data.

## Project structure

```text
api/index.js       Vercel serverless entry point
lib/app.js         API routes, sessions, security headers
lib/fare.js        Fare, coupon, GST, and fee calculations
lib/seed.js        Demo inventory and initial state
lib/store.js       Business rules and JSON persistence
lib/util.js        Shared validation and utility helpers
public/index.html  TripKaro application shell
public/styles.css  TripKaro design system and responsive UI
public/app.js      Browser application and API integration
server.js          Local Node.js HTTP server
tests/             Node.js test suite
vercel.json        Vercel routing and deployment configuration
```

## Deployment

**Live production demo:** https://tripkaro-three.vercel.app

The application is deployed on Vercel using `vercel.json` and `api/index.js`. This deployment was created from the source files committed to this repository. Git-based automatic deployments are not connected yet; connect GitHub in Vercel and link this repository to enable automatic deployments on future pushes.

## Demo limitations

- Payments are simulated; there is no payment gateway integration.
- Local data is persisted to a JSON file. Sessions are held in memory.
- On Vercel, writable storage is ephemeral and sessions are instance-local. A production deployment should use a shared database and session store.
- Flight and hotel inventory is sample data and does not represent live availability or real-world prices.
- This is an academic demonstration and is not affiliated with any airline, hotel, or travel company.

## Security notes

The API uses salted password hashing, `HttpOnly` / `SameSite` session cookies, state-changing request checks, input validation, response security headers, and server-side fare calculations. These safeguards do not turn the demo into a production booking or payment platform.
