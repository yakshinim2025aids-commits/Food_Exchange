# FoodBridge — Hyperlocal Food Waste Exchange (MERN)

FoodBridge connects restaurants, hostel messes, canteens, and event halls with verified nearby NGOs, shelters, and volunteer collectives in real time before surplus food expires.

## Tech Stack
- **Database**: MongoDB + Mongoose (`2dsphere` geospatial indexes on `User` and `Listing`; `Request`, `Pickup`, `Impact`, and `Rating` models)
- **Backend**: Express.js, Node.js, JWT auth + `bcrypt`, role-based middleware, Socket.IO, `node-cron`, Multer + Cloudinary (with local `/uploads` fallback), `qrcode`
- **Frontend**: React (Vite), React Router, Tailwind CSS, Axios, Leaflet + OpenStreetMap (`react-leaflet`), Recharts, `socket.io-client`

## Quick Start

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Configure environment**
   Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`.
   Set a strong, unique `JWT_SECRET` and a reachable `MONGO_URI`. Cloudinary keys are
   optional; without them, uploaded photos are stored locally under `server/uploads/`.

3. **Seed sample data (optional)**
   ```bash
   npm run seed
   ```
   Demo accounts (password: `password123`):
   - **Donor**: `donor@foodbridge.org`
   - **Wedding hall donor (80-meal demo listing)**: `wedding@foodbridge.org`
   - **Verified NGO**: `ngo@foodbridge.org`
   - **Pending NGO**: `pending@foodbridge.org`

4. **Create the first admin account**
   Set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters) in the server process environment, then run:
   ```bash
   npm run create-admin
   ```
   The bootstrap script creates an admin only when the database has no admin accounts. Admin registration is not available through the public API or website.
   If this database was seeded by an older project version, verify and rotate any existing demo admin credentials before deployment; bootstrap intentionally refuses to add a second admin.

5. **Run development servers**
   ```bash
   npm run dev
   ```
   - API + Socket.IO: `http://localhost:5000`
   - React Frontend: `http://localhost:5173`

## Key API Routes
- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Listings: `POST /api/listings`, `GET /api/listings/nearby?lat=&lng=&radius=`, `GET /api/listings/mine`, `PATCH /api/listings/:id`, `DELETE /api/listings/:id`
- Requests: `POST /api/requests/:listingId`, `GET /api/requests/mine`, `PATCH /api/requests/:id/accept`, `PATCH /api/requests/:id/reject`
- Pickups: `GET /api/pickups/my`, `POST /api/pickups/:listingId/confirm` (provide `otp`, `pickupPin`, or scanned `verificationToken`)
- Impact: `GET /api/impact/summary`, `GET /api/impact/donor/:id`
- Ratings: `POST /api/ratings` (available to completed pickup participants)
- My ratings: `GET /api/ratings/mine`
- Optional AI photo assessment: `POST /api/ai/food-safety-check` (multipart field `image`; requires `GEMINI_API_KEY`)
- Donor receiver matches: `GET /api/listings/:id/matches?radius=15`
- Admin (admin role required): `GET /api/admin/dashboard/stats`, `GET /api/admin/users?role=&verificationStatus=&q=&page=&limit=`, `GET /api/admin/donors/pending`, `GET /api/admin/receivers/pending`, `PATCH /api/admin/users/:userId/verification` (`action: approve|reject`)
- Admin activity: `GET /api/admin/food?status=&q=&page=&limit=`, `GET /api/admin/requests?status=&page=&limit=`, `GET /api/admin/pickups?status=&page=&limit=`

Donors and receivers must be verified by an admin before posting or requesting food. Verification decisions record their status and reviewer metadata; a rejection reason is shown to the account owner. Pickup confirmation generates impact records once per listing. The seed script preserves existing database records and adds demo donor/receiver users and listings with password `password123`; it never creates an admin account.

Socket.IO requires the same JWT used by the REST API. Receiver map searches subscribe with their current center and radius; new listing events are sent only to connected receivers in that area.

Optional bonus features: set `GEMINI_API_KEY` in `server/.env` to enable the donor photo assessment. Donors can inspect verified receiver matches ranked by distance and reliability, and the navigation includes an English/Tamil toggle.

### Demo walkthrough
1. Seed the database and log in as `wedding@foodbridge.org` to post (or reuse) the Pollachi wedding-hall listing for 80 meals.
2. Log in in a separate browser as the verified `ngo@foodbridge.org` account. Open the map around Pollachi; the listing appears and new listings are announced to connected receivers in range.
3. Request pickup. Back in the donor session, accept the request from the donor dashboard or Pickups page.
4. The receiver opens Pickups to show the QR/6-digit OTP. The donor enters the OTP to confirm the handoff.
5. The listing changes to picked, an impact record is stored, the home counters refresh, and the donor can download a contribution certificate.
