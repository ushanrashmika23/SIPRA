const express = require("express");
const tenentsController = require("../controller/tenentsController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

// Public availability check (must be declared before /:id)
router.get("/check-availability", tenentsController.checkAvailability);
router.get("/:subdomain/config", tenentsController.getTenantConfig);

// Authenticated tenant management routes (associated with teacher/user)
router.post("/", authenticate, tenentsController.createTenant);
router.get("/", authenticate, tenentsController.listMyTenants);
router.get("/subdomain/:subdomain", authenticate, tenentsController.getTenantBySubdomain);
router.get("/:id", authenticate, tenentsController.getTenantById);
router.put("/:id", authenticate, tenentsController.updateTenant);
router.patch("/:id", authenticate, tenentsController.updateTenant);
router.delete("/:id", authenticate, tenentsController.deleteTenant);
router.patch("/:id/enable", authenticate, tenentsController.enableTenant);
router.patch("/:id/disable", authenticate, tenentsController.disableTenant);
router.get("/:id/config", authenticate, tenentsController.getTenantConfig);
router.put("/:id/config", authenticate, tenentsController.updateTenantConfig);
router.patch("/:id/config", authenticate, tenentsController.updateTenantConfig);

module.exports = router;
