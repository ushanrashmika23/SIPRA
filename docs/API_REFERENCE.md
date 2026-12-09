# SIPRA API Reference

Base URL: `http://localhost:3000`
All responses use `ResponseEntity` format:
```json
{
  "status": 200,
  "message": "...",
  "data": {}
}
```

---

## Health
| Method | Endpoint | Auth | Description | Bruno Test |
|---|---|---|---|---|
| `GET` | `/health` | Public | Server health check | `bruno/auth/00-Health-Check.bru` |

---

## Auth (`/api/auth`)
| Method | Endpoint | Auth | Description | Bruno Test |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register `User` (E.164 `phone`, `password`, `fName`, `lName`, optional `email`, `channel` default `"whatsapp"`) | `bruno/auth/01-Register.bru` |
| `POST` | `/api/auth/send-otp` | Public | Send/resend 6-digit OTP via `"whatsapp"` (default) or `"email"` | `02-Send-OTP-WhatsApp.bru`, `03-Send-OTP-Email.bru` |
| `POST` | `/api/auth/verify-otp` | Public | Verify OTP by `identifier`/`phone`/`email` and issue tokens | `04-Verify-OTP.bru` |
| `POST` | `/api/auth/verify-phone` | Public | Verify phone with `phone` + `otp` | `05-Verify-Phone.bru` |
| `POST` | `/api/auth/verify-email` | Public | Verify email with `email` + `otp` | `06-Verify-Email.bru` |
| `POST` | `/api/auth/login` | Public | Login with `identifier` + `password` | `07-Login.bru` |
| `POST` | `/api/auth/login-otp` | Public | Passwordless login with `identifier` + `otp` | `15-Login-With-OTP.bru` |
| `POST` | `/api/auth/auto-login` | Public/Token | Validate `Bearer` access token or silently refresh via `refreshToken` | `08-Auto-Login.bru` |
| `POST` | `/api/auth/refresh-token` | Public | Rotate `accessToken` and `refreshToken` | `09-Refresh-Token.bru` |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset OTP (`channel` default `"whatsapp"`) | `11-Forgot-Password.bru` |
| `POST` | `/api/auth/reset-password` | Public | Reset password with `identifier`, `otp`, `newPassword` | `12-Reset-Password.bru` |
| `GET` | `/api/auth/me` | Bearer | Return sanitized `user` and captured `tenantId` (`X-Tenant-ID`) | `10-Get-Me.bru` |
| `POST` | `/api/auth/change-password` | Bearer | Change password and revoke refresh token | `13-Change-Password.bru` |
| `POST` | `/api/auth/logout` | Bearer | Revoke stored `refreshToken` | `14-Logout.bru` |

---

## Teachers (`/api/teachers`)
| Method | Endpoint | Auth | Description | Bruno Test |
|---|---|---|---|---|
| `POST` | `/api/teachers/register` | Bearer | Register `Teacher` profile for `req.user.id` | `bruno/teacher/01-Register-Teacher.bru` |
| `GET` | `/api/teachers/me` | Bearer | Get authenticated user's teacher profile | `02-Get-My-Teacher-Profile.bru` |
| `PUT` / `PATCH` | `/api/teachers/me` | Bearer | Update authenticated user's teacher profile | `03-Update-My-Teacher-Profile.bru` |
| `DELETE` | `/api/teachers/me` | Bearer | Delete authenticated user's teacher profile | `06-Delete-My-Teacher-Profile.bru` |
| `GET` | `/api/teachers` | Public | List teacher profiles (`page`, `limit`) | `04-List-Teachers.bru` |
| `GET` | `/api/teachers/:id` | Public | Get teacher profile by ID | `05-Get-Teacher-By-Id.bru` |

---

## Tenants (`/api/tenants`)
| Method | Endpoint | Auth | Description | Bruno Test |
|---|---|---|---|---|
| `GET` | `/api/tenants/check-availability` | Public | Check `name` & `subdomain` availability (including `reserved_subdomains`) | `bruno/tenant/01-Check-Availability.bru` |
| `GET` | `/api/tenants/subdomain/:subdomain` | Public | Get non-confidential basic tenant info & active `teachers` by subdomain | `bruno/tenant/11-Get-Tenant-By-Subdomain.bru` |
| `POST` | `/api/tenants` | Bearer (Teacher) | Create tenant (1 per teacher, assigns `OWNER` membership) | `02-Create-Tenant.bru` |
| `GET` | `/api/tenants` | Bearer | List tenants where user is a member (`page`, `limit`, `status`) | `03-List-My-Tenants.bru` |
| `GET` | `/api/tenants/:id` | Bearer | Get tenant by ID (membership required) | `04-Get-Tenant-By-Id.bru` |
| `PUT` / `PATCH` | `/api/tenants/:id` | Bearer | Update tenant fields (checks reserved/duplicate subdomain) | `05-Update-Tenant.bru` |
| `PATCH` | `/api/tenants/:id/disable` | Bearer | Set `status: "DISABLED"` | `06-Disable-Tenant.bru` |
| `PATCH` | `/api/tenants/:id/enable` | Bearer | Set `status: "ACTIVE"` | `07-Enable-Tenant.bru` |
| `DELETE` | `/api/tenants/:id` | Bearer | Delete tenant and its JSON config file | `08-Delete-Tenant.bru` |
| `GET` | `/api/tenants/:id/config` | Bearer | Read tenant JSON config (`uiLayout`, `packageInfo`) | `09-Get-Tenant-Config.bru` |
| `PUT` / `PATCH` | `/api/tenants/:id/config` | Bearer | Update tenant JSON config file on server | `10-Update-Tenant-Config.bru` |

---

## Classes (`/api/classes`)
All `/api/classes` routes require `Authorization: Bearer <token>`, `X-Tenant-Subdomain: <subdomain>`, `checkTenantAvailability` (active + within 14-day trial or before `nextPaymentDate`), and active `TenantMembership`.

| Method | Endpoint | Auth + Tenant | Description | Bruno Test |
|---|---|---|---|---|
| `POST` | `/api/classes` | Yes | Create class under `req.tenantId` | `bruno/class/01-Create-Class.bru` |
| `GET` | `/api/classes` | Yes | List classes for `req.tenantId` (`page`, `limit`, `is_active`, `search`) | `02-Get-All-Classes.bru` |
| `GET` | `/api/classes/:id` | Yes | Get class by ID within `req.tenantId` | `03-Get-Class-By-Id.bru` |
| `PUT` / `PATCH` | `/api/classes/:id` | Yes | Update `name`, `description`, or `is_active` | `04-Update-Class.bru` |
| `PATCH` | `/api/classes/:id/deactivate` | Yes | Set `is_active: false` | `05-Deactivate-Class.bru` |
| `PATCH` | `/api/classes/:id/activate` | Yes | Set `is_active: true` | `06-Activate-Class.bru` |
| `DELETE` | `/api/classes/:id` | Yes | Delete class within `req.tenantId` | `07-Delete-Class.bru` |

---

## Students (`/api/students`)
| Method | Endpoint | Auth | Description | Bruno Test |
|---|---|---|---|---|
| `POST` | `/api/students` | Bearer | Create `Student` profile for `userId` or `req.user.id` | `bruno/student/01-Add-Student.bru` |
| `GET` | `/api/students` | Bearer | List students (`page`, `limit`, `search`, `classId`, optional `X-Tenant-ID`) | `02-List-Students.bru` |
| `GET` | `/api/students/me` | Bearer | Get authenticated user's student profile | `03-Get-My-Student-Profile.bru` |
| `GET` | `/api/students/:id` | Bearer | Get student profile by ID (with enrolled classes) | `04-Get-Student-By-Id.bru` |
| `PUT` / `PATCH` | `/api/students/me` & `/:id` | Bearer | Update student profile fields | `05-Update-Student.bru` |
| `DELETE` | `/api/students/:id` | Bearer | Delete student profile | `10-Delete-Student.bru` |
| `POST` | `/api/students/:id/classes` | Bearer + Tenant | Assign student to one or multiple classes (`classId` / `classIds`) | `06-Assign-Student-To-Classes.bru` |
| `PATCH` | `/api/students/:id/classes/:classId/deactivate` | Bearer + Tenant | Deactivate student enrollment in class | `07-Deactivate-Student-In-Class.bru` |
| `PATCH` | `/api/students/:id/classes/:classId/activate` | Bearer + Tenant | Activate student enrollment in class | `08-Activate-Student-In-Class.bru` |
| `DELETE` | `/api/students/:id/classes/:classId` | Bearer + Tenant | Remove student from class | `09-Remove-Student-From-Class.bru` |
