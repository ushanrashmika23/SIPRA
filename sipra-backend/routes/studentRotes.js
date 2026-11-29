const express = require("express");
const studentController = require("../controller/studentController");
const { authenticate } = require("../middleware/authMiddleware");
const { checkTenantAvailability } = require("../middleware/tenantAvailabilityMiddleware");

const router = express.Router();

// Authenticated student profile CRUD (associated with User)
router.post("/", authenticate, studentController.addStudent);
router.get("/", authenticate, studentController.listStudents);
router.get("/me", authenticate, studentController.getMyStudentProfile);
router.put("/me", authenticate, studentController.updateMyStudentProfile);
router.patch("/me", authenticate, studentController.updateMyStudentProfile);
router.get("/:id", authenticate, studentController.getStudentById);
router.put("/:id", authenticate, studentController.updateStudent);
router.patch("/:id", authenticate, studentController.updateStudent);
router.delete("/:id", authenticate, studentController.deleteStudent);

// Student <-> Class enrollment routes (require available tenant via X-Tenant-ID)
router.post(
  "/:id/classes",
  authenticate,
  checkTenantAvailability,
  studentController.assignStudentToClasses
);
router.patch(
  "/:id/classes/:classId/activate",
  authenticate,
  checkTenantAvailability,
  studentController.activateStudentInClass
);
router.patch(
  "/:id/classes/:classId/deactivate",
  authenticate,
  checkTenantAvailability,
  studentController.deactivateStudentInClass
);
router.delete(
  "/:id/classes/:classId",
  authenticate,
  checkTenantAvailability,
  studentController.removeStudentFromClass
);

module.exports = router;
