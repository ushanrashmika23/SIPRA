const express = require("express");
const classController = require("../controller/classController");
const { authenticate } = require("../middleware/authMiddleware");
const { checkTenantAvailability } = require("../middleware/tenantAvailabilityMiddleware");

const router = express.Router();

// All class routes require an authenticated user and an available (active, in-trial or paid) tenant
router.use(authenticate, checkTenantAvailability);

router.post("/", classController.createClass);
router.get("/", classController.getAllClasses);
router.get("/:id", classController.getClassById);
router.put("/:id", classController.updateClass);
router.patch("/:id", classController.updateClass);
router.patch("/:id/activate", classController.activateClass);
router.patch("/:id/deactivate", classController.deactivateClass);
router.delete("/:id", classController.deleteClass);

module.exports = router;
