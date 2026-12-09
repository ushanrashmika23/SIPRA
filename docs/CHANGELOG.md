# SIPRA Project Changelog

All notable changes to the SIPRA project are logged here chronologically to maintain consistency across sessions.

---

## 2026-12-02
### Subdomain-Specific Login & Frontend API Standardization (`sipra-front`)
- **Axios & API Proxy Refactor**:
  - Rewrote server-side `proxyToBackend` in `sipra-front/lib/backend.ts` to use `axios` (`15000ms` timeout, normalized `502`/`504` error handling) and added `proxyRequest` / `proxyAuthRequest` helpers to eliminate boilerplate across all `sipra-front/app/api/**/route.ts` handlers.
  - Updated `sipra-front/lib/api.ts` (`axios`) with `15000ms` timeout, `withCredentials: true`, and a request interceptor attaching `X-Tenant-Subdomain` from the global subdomain state.
  - Updated `proxyToBackend` in `sipra-front/lib/backend.ts` to automatically forward `Authorization: Bearer <token>` (from the `httpOnly` `sipra_access_token` cookie) and `X-Tenant-Subdomain` on every backend request.
- **Global Subdomain Tracking**:
  - Created `sipra-front/lib/subdomain.ts` maintaining `globalThis.sipraSubdomain` (`string | null`) with `extractSubdomain`, `getGlobalSubdomain`, and `setGlobalSubdomain`, shared with `sipra-front/proxy.ts` and synced in `SubdomainLogger.tsx`.
- **Subdomain-Branded Universal Login (`/auth`)**:
  - Added `GET /api/tenants/subdomain/[subdomain]` proxy route in `sipra-front/app/api/tenants/subdomain/[subdomain]/route.ts`.
  - Updated `sipra-front/app/auth/page.tsx` (wrapped in `<Suspense>` for `nextConfig.cacheComponents` compatibility) with `AuthLoginClient.tsx`, `SubdomainLoginCard.tsx`, and shared `LoginForm.tsx`.
  - Root domain `/auth` renders the default teacher-only login; `<subdomain>.sipra.lk/auth` renders a tenant-branded login card (cover image, profile image, tenant name, subject, teacher name, qualifications, bio) for all users, redirecting teachers and staff to `/workspace/t` and students to `/workspace/s`.

### Public Tenant-by-Subdomain Endpoint & Role Routing (`sipra-backend`)
- Added public `GET /api/tenants/subdomain/:subdomain` (`getTenantBySubdomain` in `controller/tenentsController.js` and `routes/tenentRoutes.js`) returning only non-confidential tenant fields (`id`, `name`, `subdomain`, `subject`, `status`) and active `teachers` (`id`, `fName`, `lName`, `role`, `profileImage`, `coverImage`, `qualifications`, `bio`).
- Added Bruno test `sipra-backend/bruno/tenant/11-Get-Tenant-By-Subdomain.bru`.
- Updated `findUserByIdentifier` and `loginWithOtp` in `controller/authController.js` to include `{ id }` references for `teacher`, `staff`, and `student` in `data.user` so the frontend can route teachers and staff to `/workspace/t`.

---

## 2026-11-30
### Tenant JSON Config File (`configPath`)
- Added `configPath` (`config_path`) column to `Tenant` in `prisma/schema.prisma` (migration `add_tenant_config_path`).
- Created `sipra-backend/util/tenantConfigStorage.js` to store, read, update, and delete per-tenant JSON config files in `sipra-backend/configs/tenants/<tenantId>.json` (holding `uiLayout` and `packageInfo`).
- Updated `createTenant` in `controller/tenentsController.js` to generate the JSON config file on registration, and `deleteTenant` to remove it.
- Added `GET /api/tenants/:id/config` and `PUT/PATCH /api/tenants/:id/config` in `tenentsController.js` and `tenentRoutes.js`.
- Added Bruno tests `09-Get-Tenant-Config.bru` and `10-Update-Tenant-Config.bru`.

---

## 2026-11-29
### Tenant Subdomain Header Resolution
- Updated `middleware/tenantAvailabilityMiddleware.js` and `middleware/authMiddleware.js` to resolve tenants via `X-Tenant-Subdomain` header (`prisma.tenant.findUnique({ where: { subdomain } })`) instead of `X-Tenant-ID`.
- Updated `bruno/class/*.bru`, `bruno/student/*.bru`, `bruno/tenant/02-Create-Tenant.bru`, and `bruno/environments/Local.bru` to use `X-Tenant-Subdomain`.

### Student Management & Multi-Class Enrollment (`/api/students`)
- Implemented `sipra-backend/controller/studentController.js` and `sipra-backend/routes/studentRotes.js`, mounted at `/api/students` in `server.js`.
- Added Student CRUD (`addStudent`, `listStudents`, `getMyStudentProfile`, `getStudentById`, `updateMyStudentProfile`, `updateStudent`, `deleteStudent`) associated with `User`.
- Added multi-class enrollment endpoints (`assignStudentToClasses`, `activateStudentInClass`, `deactivateStudentInClass`, `removeStudentFromClass`) protected by `authenticate` and `checkTenantAvailability`.
- Added 10 Bruno test files in `sipra-backend/bruno/student/` and `studentId` env var in `Local.bru`.

### Graphify & Project Documentation
- Installed/configured `graphify` at repository root (`e:\SIPRA\graphify-out\`) generating `graph.json`, `graph.html`, `GRAPH_REPORT.md`, and `manifest.json` (186 nodes, 444 edges, 11 communities).
- Created structured documentation in `e:\SIPRA\docs\`:
  - `PROJECT_OVERVIEW.md`
  - `DATABASE_SCHEMA.md`
  - `API_REFERENCE.md`
  - `CHANGELOG.md`

### Class Management (`/api/classes`)
- Implemented `sipra-backend/controller/classController.js` and `sipra-backend/routes/classRoutes.js`, mounted at `/api/classes` in `server.js`.
- Protected all `/api/classes` routes with `authenticate`, `checkTenantAvailability`, and active `TenantMembership` verification.
- Added endpoints: `POST /`, `GET /`, `GET /:id`, `PUT/PATCH /:id`, `PATCH /:id/activate`, `PATCH /:id/deactivate`, `DELETE /:id`.
- Added 7 Bruno test files in `sipra-backend/bruno/class/` and `classId` env var in `Local.bru`.

### Tenant Availability Middleware
- Created `sipra-backend/middleware/tenantAvailabilityMiddleware.js` (`checkTenantAvailability`):
  - Resolves tenant from `req.tenantId` / `X-Tenant-ID` / params.
  - Verifies `status === "ACTIVE"` and either `isTrial && now < createdAt + 14 days` or `isSubscribed && now < nextPaymentDate`.

---

## 2026-11-28
### Tenant Management Refinement
- Removed duplicate `isActive` column from `Tenant` in `prisma/schema.prisma`, standardizing on `status` (`"ACTIVE"` / `"DISABLED"`).
- Added `ReservedSubdomain` (`reserved_subdomains`) model and applied migration `20261128181430_remove_tenant_is_active_add_reserved_subdomains`.
- Enforced single-tenant-per-teacher rule and reserved subdomain checks in `tenentsController.js`.

### Tenant Management (`/api/tenants`)
- Implemented `sipra-backend/controller/tenentsController.js` and `sipra-backend/routes/tenentRoutes.js`, mounted at `/api/tenants`.
- Added availability check, CRUD, enable/disable endpoints, and 8 Bruno test files in `sipra-backend/bruno/tenant/`.

### Teacher Management (`/api/teachers`)
- Implemented `sipra-backend/controller/teacherController.js` and `sipra-backend/routes/teacherRoutes.js`, mounted at `/api/teachers`.
- Added 1:1 `Teacher` registration, `/me` CRUD, public listing/lookup, and 6 Bruno test files in `sipra-backend/bruno/teacher/`.

### Server Port & Express 5 Fix
- Changed default `PORT` from `5000` (Windows `EACCES`) to `3000` in `server.js`, `.env.example`, and `Local.bru`.
- Added explicit `(err)` handling in `app.listen(PORT, (err) => ...)` so bind failures exit with code `1`.

---

## 2026-11-27
### Auth System, Strategy Pattern & ResponseEntity
- Fixed multi-line `@relation(...)` syntax errors in `prisma/schema.prisma` and switched generator to `prisma-client-js` for CommonJS.
- Implemented `util/responseEntity.js` (`{ status, message, data }`) across all controllers, middlewares, and `server.js`.
- Implemented `middleware/authMiddleware.js` (`authenticate` + `X-Tenant-ID` capture + `sanitizeUser`).
- Implemented Notification Strategy pattern in `util/notification/` (`EmailNotificationStrategy` via Google SMTP, `WhatsAppNotificationStrategy` via WhatsApp Cloud API, default channel `"whatsapp"`).
- Implemented `util/phone.js` (E.164 country-code validation), `util/token.js`, `util/otp.js`, and `util/prisma.js`.
- Implemented `controller/authController.js` & `routes/authRoutes.js` (register, login, passwordless `login-otp`, send/verify OTP, verify phone/email, auto-login, refresh token, forgot/reset/change password, me, logout) + 16 Bruno test files in `sipra-backend/bruno/auth/`.
