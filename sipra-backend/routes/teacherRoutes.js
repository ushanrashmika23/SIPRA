const express = require("express");
const teacherController = require("../controller/teacherController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

// Authenticated teacher profile routes (associated with req.user.id)
router.post("/register", authenticate, teacherController.registerTeacher);
router.get("/me", authenticate, teacherController.getMyTeacherProfile);
router.put("/me", authenticate, teacherController.updateMyTeacherProfile);
router.patch("/me", authenticate, teacherController.updateMyTeacherProfile);
router.delete("/me", authenticate, teacherController.deleteMyTeacherProfile);

// Public teacher read routes
router.get("/", teacherController.listTeachers);
router.get("/:id", teacherController.getTeacherById);

module.exports = router;
