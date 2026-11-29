const prisma = require("../util/prisma");
const ResponseEntity = require("../util/responseEntity");

const SAFE_USER_SELECT = {
  id: true,
  phone: true,
  email: true,
  fName: true,
  lName: true,
  isVerified: true,
};

const STUDENT_INCLUDE = {
  user: { select: SAFE_USER_SELECT },
  classStudents: {
    include: {
      class: {
        select: {
          id: true,
          name: true,
          description: true,
          is_active: true,
          tenantId: true,
        },
      },
    },
  },
};

/**
 * Extracts and normalizes Student profile fields from request body.
 */
function pickStudentFields(body) {
  const data = {};
  const stringFields = ["profileImage", "gender", "school", "grade"];

  for (const key of stringFields) {
    if (body[key] !== undefined) {
      data[key] = typeof body[key] === "string" ? body[key].trim() || null : body[key];
    }
  }

  if (body.dateOfBirth !== undefined) {
    if (!body.dateOfBirth) {
      data.dateOfBirth = null;
    } else {
      const parsed = new Date(body.dateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        const err = new Error("Invalid dateOfBirth format");
        err.statusCode = 400;
        throw err;
      }
      data.dateOfBirth = parsed;
    }
  }

  return data;
}

/**
 * POST /api/students
 * Creates a Student profile associated with a User (defaults to req.user.id).
 */
async function addStudent(req, res) {
  try {
    const targetUserId = (req.body && req.body.userId) || req.user.id;

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!user) {
      return ResponseEntity.notFound(res, "Associated user not found");
    }

    const existing = await prisma.student.findUnique({
      where: { id: targetUserId },
    });

    if (existing) {
      return ResponseEntity.conflict(res, "Student profile already exists for this user");
    }

    const profileData = pickStudentFields(req.body || {});

    const student = await prisma.student.create({
      data: {
        id: targetUserId,
        ...profileData,
      },
      include: STUDENT_INCLUDE,
    });

    return ResponseEntity.created(res, "Student profile created successfully", { student });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to create student profile"
    );
  }
}

/**
 * GET /api/students
 * Lists students with pagination and optional search / classId / tenantId filters.
 */
async function listStudents(req, res) {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;

    const search = req.query.search ? String(req.query.search).trim() : null;
    const classId = req.query.classId ? String(req.query.classId).trim() : null;
    const tenantId = req.tenantId || null;

    const where = {
      ...(classId
        ? {
            classStudents: {
              some: {
                classId,
                ...(tenantId ? { class: { tenantId } } : {}),
              },
            },
          }
        : tenantId
        ? {
            classStudents: {
              some: {
                class: { tenantId },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { school: { contains: search } },
              { grade: { contains: search } },
              { user: { fName: { contains: search } } },
              { user: { lName: { contains: search } } },
              { user: { phone: { contains: search } } },
            ],
          }
        : {}),
    };

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: STUDENT_INCLUDE,
      }),
      prisma.student.count({ where }),
    ]);

    return ResponseEntity.ok(res, "Students fetched successfully", {
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Failed to fetch students");
  }
}

/**
 * GET /api/students/me
 * Reads the authenticated user's own student profile.
 */
async function getMyStudentProfile(req, res) {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.user.id },
      include: STUDENT_INCLUDE,
    });

    if (!student) {
      return ResponseEntity.notFound(res, "Student profile not found");
    }

    return ResponseEntity.ok(res, "Student profile fetched successfully", { student });
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Failed to fetch student profile");
  }
}

/**
 * GET /api/students/:id
 * Reads a single student profile by ID.
 */
async function getStudentById(req, res) {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: STUDENT_INCLUDE,
    });

    if (!student) {
      return ResponseEntity.notFound(res, "Student profile not found");
    }

    return ResponseEntity.ok(res, "Student profile fetched successfully", { student });
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Failed to fetch student profile");
  }
}

/**
 * Shared student profile update helper.
 */
async function updateStudentByTargetId(req, res, targetId) {
  try {
    const existing = await prisma.student.findUnique({
      where: { id: targetId },
    });

    if (!existing) {
      return ResponseEntity.notFound(res, "Student profile not found");
    }

    const updates = pickStudentFields(req.body || {});
    if (Object.keys(updates).length === 0) {
      return ResponseEntity.badRequest(res, "At least one student profile field must be provided");
    }

    const student = await prisma.student.update({
      where: { id: targetId },
      data: updates,
      include: STUDENT_INCLUDE,
    });

    return ResponseEntity.ok(res, "Student profile updated successfully", { student });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to update student profile"
    );
  }
}

/**
 * PUT / PATCH /api/students/me
 */
async function updateMyStudentProfile(req, res) {
  return updateStudentByTargetId(req, res, req.user.id);
}

/**
 * PUT / PATCH /api/students/:id
 */
async function updateStudent(req, res) {
  return updateStudentByTargetId(req, res, req.params.id);
}

/**
 * DELETE /api/students/:id
 */
async function deleteStudent(req, res) {
  try {
    const existing = await prisma.student.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return ResponseEntity.notFound(res, "Student profile not found");
    }

    await prisma.student.delete({
      where: { id: req.params.id },
    });

    return ResponseEntity.ok(res, "Student profile deleted successfully");
  } catch (error) {
    return ResponseEntity.serverError(res, error.message || "Failed to delete student profile");
  }
}

/**
 * POST /api/students/:id/classes
 * Assigns a student to one or multiple classes under the available tenant (X-Tenant-ID).
 */
async function assignStudentToClasses(req, res) {
  try {
    const studentId = req.params.id;
    const { classId, classIds } = req.body || {};

    const ids = Array.isArray(classIds)
      ? classIds.map((id) => String(id).trim()).filter(Boolean)
      : classId
      ? [String(classId).trim()]
      : [];

    const uniqueClassIds = [...new Set(ids)];
    if (uniqueClassIds.length === 0) {
      return ResponseEntity.badRequest(res, "Provide classId or a non-empty classIds array");
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      return ResponseEntity.notFound(res, "Student profile not found");
    }

    const classes = await prisma.class.findMany({
      where: {
        id: { in: uniqueClassIds },
        tenantId: req.tenantId,
      },
      select: { id: true, name: true, is_active: true },
    });

    if (classes.length !== uniqueClassIds.length) {
      return ResponseEntity.notFound(
        res,
        "One or more classes were not found in the specified tenant"
      );
    }

    const inactiveClass = classes.find((c) => !c.is_active);
    if (inactiveClass) {
      return ResponseEntity.badRequest(
        res,
        `Cannot assign student to inactive class: ${inactiveClass.name}`
      );
    }

    await prisma.$transaction(
      uniqueClassIds.map((cid) =>
        prisma.classStudent.upsert({
          where: { classId_studentId: { classId: cid, studentId } },
          create: { classId: cid, studentId, isActive: true },
          update: { isActive: true },
        })
      )
    );

    const updatedStudent = await prisma.student.findUnique({
      where: { id: studentId },
      include: STUDENT_INCLUDE,
    });

    return ResponseEntity.ok(res, "Student assigned to classes successfully", {
      student: updatedStudent,
    });
  } catch (error) {
    return ResponseEntity.serverError(
      res,
      error.message || "Failed to assign student to classes"
    );
  }
}

/**
 * Shared helper to activate or deactivate a student's enrollment in a class.
 */
async function setStudentClassActiveState(req, res, isActive) {
  try {
    const { id: studentId, classId } = req.params;

    const enrollment = await prisma.classStudent.findFirst({
      where: {
        studentId,
        classId,
        class: { tenantId: req.tenantId },
      },
    });

    if (!enrollment) {
      return ResponseEntity.notFound(
        res,
        "Student enrollment not found for this class in the specified tenant"
      );
    }

    const updated = await prisma.classStudent.update({
      where: { classId_studentId: { classId, studentId } },
      data: { isActive },
      include: {
        class: {
          select: { id: true, name: true, tenantId: true, is_active: true },
        },
        student: {
          include: { user: { select: SAFE_USER_SELECT } },
        },
      },
    });

    return ResponseEntity.ok(
      res,
      `Student class enrollment ${isActive ? "activated" : "deactivated"} successfully`,
      { enrollment: updated }
    );
  } catch (error) {
    return ResponseEntity.serverError(
      res,
      error.message || `Failed to ${isActive ? "activate" : "deactivate"} student enrollment`
    );
  }
}

/**
 * PATCH /api/students/:id/classes/:classId/activate
 */
async function activateStudentInClass(req, res) {
  return setStudentClassActiveState(req, res, true);
}

/**
 * PATCH /api/students/:id/classes/:classId/deactivate
 */
async function deactivateStudentInClass(req, res) {
  return setStudentClassActiveState(req, res, false);
}

/**
 * DELETE /api/students/:id/classes/:classId
 * Unenrolls a student from a class.
 */
async function removeStudentFromClass(req, res) {
  try {
    const { id: studentId, classId } = req.params;

    const enrollment = await prisma.classStudent.findFirst({
      where: {
        studentId,
        classId,
        class: { tenantId: req.tenantId },
      },
    });

    if (!enrollment) {
      return ResponseEntity.notFound(
        res,
        "Student enrollment not found for this class in the specified tenant"
      );
    }

    await prisma.classStudent.delete({
      where: { classId_studentId: { classId, studentId } },
    });

    return ResponseEntity.ok(res, "Student removed from class successfully");
  } catch (error) {
    return ResponseEntity.serverError(
      res,
      error.message || "Failed to remove student from class"
    );
  }
}

module.exports = {
  addStudent,
  listStudents,
  getMyStudentProfile,
  getStudentById,
  updateMyStudentProfile,
  updateStudent,
  deleteStudent,
  assignStudentToClasses,
  activateStudentInClass,
  deactivateStudentInClass,
  removeStudentFromClass,
};
