# SIPRA Project Overview & Agent Consistency Guide

This document is the canonical reference for the SIPRA backend architecture, conventions, and tooling. Any AI agent or developer modifying this repository **must** follow these conventions and update `docs/` + `graphify-out/` after changes.

---

## 1. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Runtime | Node.js (v24+) | CommonJS (`"type": "commonjs"`) |
| Framework | Express `^5.3.0` | `app.listen(PORT, (err) => ...)` passes `err` on bind failure |
| ORM | Prisma `^7.10.1` | `prisma-client-js` generator outputting to `sipra-backend/generated/prisma` |
| DB Driver / Adapter | `@prisma/adapter-mariadb` + `mariadb` | MySQL (`sipra_db`) configured via `prisma7.config.ts` & `.env` |
| Auth | `jsonwebtoken` + `bcrypt` | Short-lived access JWT + DB-hashed refresh JWT |
| Notifications | `nodemailer` (Google SMTP) + `fetch` (WhatsApp Cloud API) | Strategy pattern; default channel is `"whatsapp"` |
| API Tests | Bruno (`sipra-backend/bruno/`) | `.bru` files for every endpoint |
| Frontend | Next.js `16.4.6` + React `19.3.0` | App Router, Tailwind CSS v4, Axios (`sipra-front/`) |
| Code Graph | `graphify` (`graphify-out/`) | Knowledge graph at `e:\SIPRA\graphify-out\` |

---

## 2. Directory Structure

```text
SIPRA/
├── docs/                                # Project documentation & change logs (this folder)
│   ├── PROJECT_OVERVIEW.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_REFERENCE.md
│   └── CHANGELOG.md
├── graphify-out/                        # Knowledge graph (graph.json, graph.html, GRAPH_REPORT.md)
└── sipra-backend/
    ├── server.js                        # Express entry point (default PORT=3000)
    ├── package.json
    ├── prisma7.config.ts                # Prisma 7 datasource & migration config
    ├── .env / .env.example              # Environment variables
    ├── prisma/
    │   ├── schema.prisma                # MySQL Prisma schema
    │   └── migrations/                  # Applied Prisma migrations
    ├── generated/prisma/                # Generated CommonJS Prisma Client
    ├── controller/
    │   ├── authController.js            # User auth, OTP, auto-login, password reset
    │   ├── teacherController.js         # Teacher profile CRUD (1:1 with User)
    │   ├── tenentsController.js         # Tenant CRUD, availability, enable/disable
    │   ├── classController.js           # Class CRUD, activate/deactivate (scoped to Tenant)
    │   └── studentController.js         # Student CRUD & multi-class enrollment
    ├── routes/
    │   ├── authRoutes.js                # /api/auth
    │   ├── teacherRoutes.js             # /api/teachers
    │   ├── tenentRoutes.js              # /api/tenants
    │   ├── classRoutes.js               # /api/classes
    │   └── studentRotes.js              # /api/students
    ├── middleware/
    │   ├── authMiddleware.js            # Bearer JWT verification + X-Tenant-ID capture
    │   └── tenantAvailabilityMiddleware.js # Active status + 14-day trial / billing check
    ├── util/
    │   ├── prisma.js                    # Singleton PrismaClient with PrismaMariaDb adapter
    │   ├── responseEntity.js            # Standardized { status, message, data } responses
    │   ├── token.js                     # JWT sign/verify + SHA-256 refresh token hashing
    │   ├── otp.js                       # 6-digit crypto OTP + expiry helper
    │   ├── phone.js                     # E.164 phone normalization & validation
    │   └── notification/                # Notification Strategy pattern
    │       ├── NotificationStrategy.js
    │       ├── EmailNotificationStrategy.js
    │       ├── WhatsAppNotificationStrategy.js
    │       └── NotificationContext.js
    └── bruno/                           # Bruno API test collection
        ├── bruno.json
        ├── environments/Local.bru
        ├── auth/                        # 16 auth & health test files
        ├── teacher/                     # 6 teacher test files
        ├── tenant/                      # 11 tenant test files
        └── class/                       # 7 class test files
└── sipra-front/                         # Next.js frontend (App Router + Axios BFF)
    ├── proxy.ts                         # Subdomain extraction (`x-subdomain` header)
    ├── lib/
    │   ├── api.ts                       # Client Axios instance (`X-Tenant-Subdomain` interceptor)
    │   ├── backend.ts                   # Server Axios proxy + httpOnly auth cookies
    │   └── subdomain.ts                 # Global `sipraSubdomain` state & hostname parser
    └── app/
        ├── api/                         # Next.js BFF route handlers -> Express backend
        ├── auth/                        # Default teacher login, subdomain login, registration
        └── workspace/                   # Teacher (`/workspace/t`) & Student (`/workspace/s`) portals
```

---

## 3. Mandatory Architectural Conventions

1. **Standardized Response Envelope (`ResponseEntity`)**:
   - Every HTTP response (controllers, middlewares, 404, global error handler) **must** use `util/responseEntity.js` and return `{ status, message, data }`.
2. **Phone Number Format**:
   - All phone numbers **must** include a country code in E.164 format (`/^\+[1-9]\d{7,14}$/`), validated via `util/phone.js` (`normalizeAndValidatePhone`).
3. **Notification Strategy Pattern**:
   - Default OTP/notification channel is `"whatsapp"`.
   - Use `NotificationContext.forChannel(channel)` (`"whatsapp"` or `"email"`). Both strategies gracefully simulate delivery in local dev if credentials are unset.
4. **Authentication & Tenant Context**:
   - `authenticate` (`middleware/authMiddleware.js`) verifies `Authorization: Bearer <accessToken>`, attaches sanitized `req.user`, and captures `X-Tenant-Subdomain` into `req.tenantSubdomain`.
   - `checkTenantAvailability` (`middleware/tenantAvailabilityMiddleware.js`) resolves the tenant by `X-Tenant-Subdomain` (setting `req.tenantId`, `req.tenantSubdomain`, and `req.tenant`), verifies `status === "ACTIVE"`, and checks `isTrial && now < createdAt + 14 days` or `isSubscribed && now < nextPaymentDate`.
5. **Windows Port Binding**:
   - Default `PORT` is `3000` (port `5000` is reserved on Windows Hyper-V/WinNAT and throws `EACCES`).
6. **Agent Consistency Workflow**:
   - Whenever endpoints, models, or middlewares change:
     1. Update `docs/API_REFERENCE.md`, `docs/DATABASE_SCHEMA.md`, and `docs/CHANGELOG.md`.
     2. Add/update corresponding `.bru` files in `sipra-backend/bruno/`.
     3. Refresh `graphify-out/` so the knowledge graph stays current.
