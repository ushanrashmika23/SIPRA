# SIPRA Database Schema Reference

Database: **MySQL** (`sipra_db`) managed via **Prisma ORM 7** (`sipra-backend/prisma/schema.prisma`).
Generator: `prisma-client-js` -> `sipra-backend/generated/prisma`.

---

## Models

### 1. `User` (`users`)
| Field | Type | Constraints / Default | Purpose |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid()) @db.Char(36)` | Primary key |
| `phone` | `String` | `@unique @db.VarChar(20)` | E.164 phone with country code |
| `passwordHash` | `String` | `@map("password_hash") @db.VarChar(255)` | bcrypt hash |
| `fName` | `String` | `@map("f_name") @db.VarChar(100)` | First name |
| `lName` | `String` | `@map("l_name") @db.VarChar(100)` | Last name |
| `email` | `String?` | `@unique @db.VarChar(191)` | Optional email |
| `otp` | `String?` | `@db.VarChar(10)` | Active 6-digit OTP |
| `otpExpiresAt` | `DateTime?` | `@map("otp_expires_at")` | OTP expiration timestamp |
| `isVerified` | `Boolean` | `@default(false) @map("is_verified")` | Verification status |
| `refreshToken` | `String?` | `@map("refresh_token") @db.Text` | SHA-256 hashed refresh JWT |
| `createdAt` / `updatedAt` | `DateTime` | Auto-managed | Timestamps |

Relations: `teacher` (`Teacher?`), `student` (`Student?`), `staff` (`Staff?`), `memberships` (`TenantMembership[]`).

### 2. `Teacher` (`teachers`)
- 1:1 with `User` (`id` is PK and FK -> `users.id`, `onDelete: Cascade`).
- Fields: `profileImage`, `coverImage`, `qualifications`, `bio`, `nic`.

### 3. `Student` (`students`)
- 1:1 with `User` (`id` is PK and FK -> `users.id`, `onDelete: Cascade`).
- Fields: `profileImage`, `dateOfBirth`, `gender`, `school`, `grade`, `classStudents` (`ClassStudent[]`).

### 4. `Staff` (`staff`)
- 1:1 with `User` (`id` is PK and FK -> `users.id`, `onDelete: Cascade`).
- Fields: `profileImage`, `designation`.

### 5. `Tenant` (`tenants`)
| Field | Type | Constraints / Default | Purpose |
|---|---|---|---|
| `id` | `String` | `@id @default(uuid()) @db.Char(36)` | Primary key |
| `name` | `String` | `@db.VarChar(191)` | Tenant display name |
| `status` | `String` | `@default("ACTIVE") @db.VarChar(30)` | `"ACTIVE"` or `"DISABLED"` |
| `subdomain` | `String` | `@unique @db.VarChar(100)` | Unique slug |
| `isTrial` | `Boolean` | `@default(true) @map("is_trial")` | 14-day trial flag |
| `isSubscribed` | `Boolean` | `@default(false) @map("is_subscribed")` | Paid subscription flag |
| `nextPaymentDate` | `DateTime?` | `@map("next_payment_date")` | Next billing date |
| `subject` | `String?` | `@db.VarChar(100)` | Subject focus |
| `configPath` | `String?` | `@map("config_path") @db.VarChar(255)` | Relative path to server JSON config file (`configs/tenants/<id>.json`) |

Relations: `memberships` (`TenantMembership[]`), `classes` (`Class[]`).
Note: `isActive` was removed in favor of `status`. One teacher can create only one tenant.

### 6. `ReservedSubdomain` (`reserved_subdomains`)
- Fields: `id`, `subdomain` (`@unique @db.VarChar(100)`), `reason` (`String?`), `createdAt`.
- Checked during `/api/tenants/check-availability`, `POST /api/tenants`, and `PATCH/PUT /api/tenants/:id`.

### 7. `Role` (`roles`), `Permission` (`permissions`), `TenantMembership` (`tenant_memberships`), `MembershipPermission` (`membership_permissions`)
- `TenantMembership`: unique `(userId, tenantId)`, links `User`, `Tenant`, `Role` (`onDelete: Restrict`).
- `MembershipPermission`: composite PK `(membershipId, permissionId)`.

### 8. `Class` (`classes`) & `ClassStudent` (`class_students`)
- `Class`: `id`, `name`, `description`, `is_active` (`@default(true)`), `tenantId` (`onDelete: Cascade`), `classStudents` (`ClassStudent[]`).
- `ClassStudent`: composite PK `(classId, studentId)`, `isActive` (`@default(true)`).
