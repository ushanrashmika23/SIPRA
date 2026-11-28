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

/**
 * Extracts optional teacher profile fields from request body.
 */
function pickTeacherFields(body) {
    const allowed = ["profileImage", "coverImage", "qualifications", "bio", "nic"];
    const data = {};

    for (const key of allowed) {
        if (body[key] !== undefined) {
            data[key] = typeof body[key] === "string" ? body[key].trim() || null : body[key];
        }
    }

    return data;
}

/**
 * POST /api/teachers/register
 * Registers teacher profile data for the currently authenticated User.
 */
async function registerTeacher(req, res) {
    try {
        const userId = req.user.id;

        const existing = await prisma.teacher.findUnique({
            where: { id: userId },
        });

        if (existing) {
            return ResponseEntity.conflict(res, "Teacher profile is already registered for this user");
        }

        const profileData = pickTeacherFields(req.body || {});

        const teacher = await prisma.teacher.create({
            data: {
                id: userId,
                ...profileData,
            },
            include: {
                user: { select: SAFE_USER_SELECT },
            },
        });

        return ResponseEntity.created(res, "Teacher profile registered successfully", {
            teacher,
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to register teacher profile");
    }
}

/**
 * GET /api/teachers/me
 * Retrieves the authenticated user's teacher profile.
 */
async function getMyTeacherProfile(req, res) {
    try {
        const teacher = await prisma.teacher.findUnique({
            where: { id: req.user.id },
            include: {
                user: { select: SAFE_USER_SELECT },
            },
        });

        if (!teacher) {
            return ResponseEntity.notFound(res, "Teacher profile not found");
        }

        return ResponseEntity.ok(res, "Teacher profile fetched successfully", {
            teacher,
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to fetch teacher profile");
    }
}

/**
 * PUT / PATCH /api/teachers/me
 * Updates the authenticated user's teacher profile.
 */
async function updateMyTeacherProfile(req, res) {
    try {
        const existing = await prisma.teacher.findUnique({
            where: { id: req.user.id },
        });

        if (!existing) {
            return ResponseEntity.notFound(res, "Teacher profile not found");
        }

        const updates = pickTeacherFields(req.body || {});
        if (Object.keys(updates).length === 0) {
            return ResponseEntity.badRequest(res, "At least one teacher profile field must be provided");
        }

        const teacher = await prisma.teacher.update({
            where: { id: req.user.id },
            data: updates,
            include: {
                user: { select: SAFE_USER_SELECT },
            },
        });

        return ResponseEntity.ok(res, "Teacher profile updated successfully", {
            teacher,
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to update teacher profile");
    }
}

/**
 * DELETE /api/teachers/me
 * Deletes the authenticated user's teacher profile.
 */
async function deleteMyTeacherProfile(req, res) {
    try {
        const existing = await prisma.teacher.findUnique({
            where: { id: req.user.id },
        });

        if (!existing) {
            return ResponseEntity.notFound(res, "Teacher profile not found");
        }

        await prisma.teacher.delete({
            where: { id: req.user.id },
        });

        return ResponseEntity.ok(res, "Teacher profile deleted successfully");
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to delete teacher profile");
    }
}

/**
 * GET /api/teachers
 * Lists teacher profiles with pagination.
 */
async function listTeachers(req, res) {
    try {
        const page = Math.max(1, Number(req.query.page || 1));
        const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
        const skip = (page - 1) * limit;

        const [teachers, total] = await Promise.all([
            prisma.teacher.findMany({
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: {
                    user: {
                        select: {
                            id: true,
                            fName: true,
                            lName: true,
                        },
                    },
                },
            }),
            prisma.teacher.count(),
        ]);

        return ResponseEntity.ok(res, "Teachers fetched successfully", {
            teachers,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to fetch teachers");
    }
}

/**
 * GET /api/teachers/:id
 * Fetches a single teacher profile by ID.
 */
async function getTeacherById(req, res) {
    try {
        const teacher = await prisma.teacher.findUnique({
            where: { id: req.params.id },
            include: {
                user: {
                    select: {
                        id: true,
                        fName: true,
                        lName: true,
                    },
                },
            },
        });

        if (!teacher) {
            return ResponseEntity.notFound(res, "Teacher profile not found");
        }

        return ResponseEntity.ok(res, "Teacher profile fetched successfully", {
            teacher,
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to fetch teacher profile");
    }
}

module.exports = {
    registerTeacher,
    getMyTeacherProfile,
    updateMyTeacherProfile,
    deleteMyTeacherProfile,
    listTeachers,
    getTeacherById,
};
