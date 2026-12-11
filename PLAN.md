# FoodBridge — Hyperlocal Food Waste Exchange
## Implementation Plan & Architecture

### Folder Structure
```text
FOOD EXCHANGE/
├── package.json                  # Root orchestration scripts (dev, install:all, seed, build)
├── PLAN.md                       # Architecture & phased implementation plan
├── README.md                     # Setup, env vars, and usage guide
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── .env
│   ├── server.js                 # HTTP + Express + Socket.IO entrypoint
│   ├── seed.js                   # Sample donors, verified NGOs, admin & listings
│   ├── uploads/                  # Local fallback storage when Cloudinary keys are absent
│   └── src/
│       ├── config/
│       │   ├── db.js             # MongoDB connection & 2dsphere index assurance
│       │   └── cloudinary.js     # Cloudinary config with graceful local fallback
│       ├── models/
│       │   ├── User.js           # Donor / Receiver / Admin with 2dsphere location & impact stats
│       │   ├── FoodListing.js    # Surplus food with 2dsphere index, safeUntil, dietary tags
│       │   └── PickupRequest.js  # Claim/approval lifecycle, QR token, 6-digit PIN, chat notes
│       ├── middleware/
│       │   ├── auth.js           # JWT verification, role guard, verified-receiver guard
│       │   ├── upload.js         # Multer configuration
│       │   └── errorHandler.js   # Centralized API error formatting
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── foodRoutes.js
│       │   ├── pickupRoutes.js
│       │   ├── impactRoutes.js
│       │   ├── adminRoutes.js
│       │   └── aiRoutes.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── foodController.js
│       │   ├── pickupController.js
│       │   ├── impactController.js
│       │   ├── adminController.js
│       │   └── aiController.js
│       ├── jobs/
│       │   └── expiryJob.js      # node-cron auto-expiry job + Socket.IO broadcast
│       └── socket/
│           └── socketHandler.js  # Socket.IO auth/room registration & real-time events
└── client/
    ├── package.json
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── api/
        │   └── axios.js          # Axios instance with JWT interceptor
        ├── context/
        │   ├── AuthContext.jsx
        │   └── SocketContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── LocationPickerMap.jsx
        │   ├── LiveFoodMap.jsx
        │   ├── FoodCard.jsx
        │   ├── PickupQRModal.jsx
        │   ├── VerifyPickupModal.jsx
        │   └── SafetyCheckBadge.jsx
        └── pages/
            ├── HomePage.jsx
            ├── LoginPage.jsx
            ├── RegisterPage.jsx
            ├── LiveMapPage.jsx
            ├── DonorDashboardPage.jsx
            ├── PostFoodPage.jsx
            ├── PickupsPage.jsx
            ├── ImpactDashboardPage.jsx
            └── AdminPage.jsx
```

### Build Phases
1. **Phase 1 — Setup & Scaffold**: Initialize `server/` and `client/` packages, Express health API, MongoDB connection, Vite + React + Tailwind CSS, and verify both run.
2. **Phase 2 — Models, Auth & RBAC**: `User`, `FoodListing`, `PickupRequest` schemas with `2dsphere` geospatial indexes, `bcrypt` + JWT auth, role/verification middleware, seed data, Login/Register UI.
3. **Phase 3 — Food Listings, Geospatial Queries, Uploads & Auto-Expiry**: Surplus food CRUD, `$nearSphere` radius queries, Multer + Cloudinary upload (with local fallback), `node-cron` auto-expiry job, Donor Dashboard & Post Food page.
4. **Phase 4 — Live Leaflet Map, Socket.IO & QR Pickups**: Interactive OpenStreetMap + Leaflet markers/radius, real-time Socket.IO events, atomic pickup requests, `qrcode` QR + PIN generation & verification.
5. **Phase 5 — Social Impact Dashboard & Admin Verification**: Aggregation pipelines for meals saved, kg rescued, CO2 avoided; Recharts charts & leaderboard; Admin receiver verification panel.
6. **Phase 6 — Gemini AI Food-Photo Safety Check & Verification**: Optional Gemini multimodal safety/freshness analyzer integrated into Post Food UI, full production build check & end-to-end test.
