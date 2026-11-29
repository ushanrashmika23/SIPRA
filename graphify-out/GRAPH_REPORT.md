# Graph Report - SIPRA  (2026-11-29)

## Corpus Check
- Corpus is ~8,198 words - fits in a single context window. You may not need a graph.

## Summary
- 186 nodes · 444 edges · 11 communities (8 shown, 3 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 46 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8

## God Nodes (most connected - your core abstractions)
1. `ResponseEntity` - 18 edges
2. `verifyOtp()` - 11 edges
3. `issueSessionTokens()` - 9 edges
4. `login()` - 9 edges
5. `loginWithOtp()` - 9 edges
6. `autoLogin()` - 9 edges
7. `findUserByIdentifier()` - 8 edges
8. `register()` - 8 edges
9. `createTenant()` - 8 edges
10. `updateTenant()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `register()` --calls--> `sanitizeUser()`  [EXTRACTED]
  sipra-backend/controller/authController.js → sipra-backend/middleware/authMiddleware.js
- `register()` --calls--> `normalizeAndValidatePhone()`  [EXTRACTED]
  sipra-backend/controller/authController.js → sipra-backend/util/phone.js
- `authenticate()` --calls--> `verifyAccessToken()`  [EXTRACTED]
  sipra-backend/middleware/authMiddleware.js → sipra-backend/util/token.js
- `findUserByIdentifier()` --calls--> `normalizeAndValidatePhone()`  [EXTRACTED]
  sipra-backend/controller/authController.js → sipra-backend/util/phone.js
- `issueSessionTokens()` --calls--> `generateAccessToken()`  [EXTRACTED]
  sipra-backend/controller/authController.js → sipra-backend/util/token.js

## Import Cycles
- None detected.

## Communities (11 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (31): bcrypt, cors, dot-env, jsonwebtoken, mariadb, nodemailer, prisma, @prisma/adapter-mariadb (+23 more)

### Community 1 - "Community 1"
Cohesion: 0.14
Nodes (27): autoLogin(), bcrypt, BCRYPT_ROUNDS, dispatchOtp(), findUserByIdentifier(), issueSessionTokens(), login(), loginWithOtp() (+19 more)

### Community 2 - "Community 2"
Cohesion: 0.22
Nodes (16): register(), createClass(), checkAvailability(), createTenant(), deleteTenant(), disableTenant(), enableTenant(), findAuthorizedTenant() (+8 more)

### Community 3 - "Community 3"
Cohesion: 0.17
Nodes (15): express, authenticate(), express@^5.3.0, express, router, express, router, express (+7 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (6): EmailNotificationStrategy, nodemailer, NotificationContext, STRATEGIES, NotificationStrategy, WhatsAppNotificationStrategy

### Community 5 - "Community 5"
Cohesion: 0.19
Nodes (12): activateClass(), deactivateClass(), deleteClass(), ensureTenantMembership(), findTenantClassOrThrow(), getAllClasses(), getClassById(), setClassActiveState() (+4 more)

### Community 6 - "Community 6"
Cohesion: 0.23
Nodes (15): changePassword(), forgotPassword(), getMe(), logout(), sendOtp(), deleteMyTeacherProfile(), getMyTeacherProfile(), getTeacherById() (+7 more)

### Community 7 - "Community 7"
Cohesion: 0.28
Nodes (11): `membership_permissions`, `permissions`, `roles`, `staff`, `students`, `teachers`, `tenant_memberships`, `tenants` (+3 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ResponseEntity` connect `Community 2` to `Community 1`, `Community 3`, `Community 5`, `Community 6`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.0748663101604278 - nodes in this community are weakly interconnected._
- **Why does `bcrypt` connect `Community 0` to `Community 1`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.13825757575757575 - nodes in this community are weakly interconnected._
- **Why does `express` connect `Community 3` to `Community 0`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `Community 4` be split into smaller, more focused modules?**
  _Cohesion score 0.14736842105263157 - nodes in this community are weakly interconnected._