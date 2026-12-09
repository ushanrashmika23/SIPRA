const prisma = require("../util/prisma");
const ResponseEntity = require("../util/responseEntity");

/**
 * Ensures the authenticated user belongs to the target tenant.
 */
async function ensureTenantMembership(userId, tenantId) {
  const membership = await prisma.tenantMembership.findUnique({
    where: {
      userId_tenantId: { userId, tenantId },
    },
    select: { id: true, status: true },
  });

  if (!membership || membership.status !== "ACTIVE") {
    const err = new Error("You do not have active access to this tenant"); 
    err.statusCode = 403;
    throw err;
  }

  return membership;
}

/**
 * Finds a class belonging to the active tenant or throws 404.
 */
async function findTenantClassOrThrow(classId, tenantId) {
  const cls = await prisma.class.findFirst({
    where: { id: classId, tenantId },
    include: {
      _count: {
        select: { classStudents: true },
      },
    },
  });

  if (!cls) {
    const err = new Error("Class not found in this tenant");
    err.statusCode = 404;
    throw err;
  }

  return cls;
}

/**
 * POST /api/classes
 * Creates a new class under the available tenant.
 */
async function createClass(req, res) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);

    const { name, description, is_active, class_fee } = req.body || {};
    if (!name || !String(name).trim()) {
      return ResponseEntity.badRequest(res, "Class name is required");
    }

    let parsedFee = 0;
    if (class_fee !== undefined && class_fee !== null && class_fee !== "") {
      parsedFee = Number(class_fee);
      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        return ResponseEntity.badRequest(
          res,
          "Class fee must be a valid non-negative number"
        );
      }
    }

    const trimmedName = String(name).trim();
    const duplicate = await prisma.class.findFirst({
      where: { tenantId: req.tenantId, name: trimmedName },
      select: { id: true },
    });

    if (duplicate) {
      return ResponseEntity.conflict(
        res,
        "A class with this name already exists in this tenant"
      );
    }

    const created = await prisma.class.create({
      data: {
        tenantId: req.tenantId,
        name: trimmedName,
        description: description ? String(description).trim() : null,
        is_active: is_active !== undefined ? Boolean(is_active) : true,
        class_fee: parsedFee,
      },
      include: {
        _count: {
          select: { classStudents: true },
        },
      },
    });

    return ResponseEntity.created(res, "Class created successfully", { class: created });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to create class"
    );
  }
}

/**
 * GET /api/classes
 * Lists all classes for the available tenant with pagination and optional filters.
 */
async function getAllClasses(req, res) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;

    const where = {
      tenantId: req.tenantId,
      ...(req.query.is_active !== undefined
        ? { is_active: req.query.is_active === "true" }
        : {}),
      ...(req.query.search
        ? { name: { contains: String(req.query.search).trim() } }
        : {}),
    };

    const [classes, total] = await Promise.all([
      prisma.class.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          _count: {
            select: { classStudents: true },
          },
        },
      }),
      prisma.class.count({ where }),
    ]);

    return ResponseEntity.ok(res, "Classes fetched successfully", {
      classes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to fetch classes"
    );
  }
}

/**
 * GET /api/classes/:id
 * Fetches a single class by ID within the available tenant.
 */
async function getClassById(req, res) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);
    const cls = await findTenantClassOrThrow(req.params.id, req.tenantId);

    return ResponseEntity.ok(res, "Class fetched successfully", { class: cls });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to fetch class"
    );
  }
}

/**
 * PUT / PATCH /api/classes/:id
 * Updates a class within the available tenant.
 */
async function updateClass(req, res) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);
    const existing = await findTenantClassOrThrow(req.params.id, req.tenantId);

    const { name, description, is_active, class_fee } = req.body || {};
    const data = {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return ResponseEntity.badRequest(res, "Class name cannot be empty");
      }
      if (trimmedName !== existing.name) {
        const duplicate = await prisma.class.findFirst({
          where: {
            tenantId: req.tenantId,
            name: trimmedName,
            NOT: { id: existing.id },
          },
          select: { id: true },
        });
        if (duplicate) {
          return ResponseEntity.conflict(
            res,
            "A class with this name already exists in this tenant"
          );
        }
      }
      data.name = trimmedName;
    }

    if (description !== undefined) {
      data.description = description ? String(description).trim() : null;
    }

    if (is_active !== undefined) {
      data.is_active = Boolean(is_active);
    }

    if (class_fee !== undefined) {
      const parsedFee =
        class_fee === null || class_fee === "" ? 0 : Number(class_fee);
      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        return ResponseEntity.badRequest(
          res,
          "Class fee must be a valid non-negative number"
        );
      }
      data.class_fee = parsedFee;
    }

    if (Object.keys(data).length === 0) {
      return ResponseEntity.badRequest(res, "At least one updatable field must be provided");
    }

    const updated = await prisma.class.update({
      where: { id: existing.id },
      data,
      include: {
        _count: {
          select: { classStudents: true },
        },
      },
    });

    return ResponseEntity.ok(res, "Class updated successfully", { class: updated });
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to update class"
    );
  }
}

/**
 * Shared helper for activating/deactivating a class.
 */
async function setClassActiveState(req, res, isActive) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);
    const existing = await findTenantClassOrThrow(req.params.id, req.tenantId);

    const updated = await prisma.class.update({
      where: { id: existing.id },
      data: { is_active: isActive },
      include: {
        _count: {
          select: { classStudents: true },
        },
      },
    });

    return ResponseEntity.ok(
      res,
      `Class ${isActive ? "activated" : "deactivated"} successfully`,
      { class: updated }
    );
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || `Failed to ${isActive ? "activate" : "deactivate"} class`
    );
  }
}

/**
 * PATCH /api/classes/:id/activate
 */
async function activateClass(req, res) {
  return setClassActiveState(req, res, true);
}

/**
 * PATCH /api/classes/:id/deactivate
 */
async function deactivateClass(req, res) {
  return setClassActiveState(req, res, false);
}

/**
 * DELETE /api/classes/:id
 * Deletes a class within the available tenant.
 */
async function deleteClass(req, res) {
  try {
    await ensureTenantMembership(req.user.id, req.tenantId);
    const existing = await findTenantClassOrThrow(req.params.id, req.tenantId);

    await prisma.class.delete({
      where: { id: existing.id },
    });

    return ResponseEntity.ok(res, "Class deleted successfully");
  } catch (error) {
    return ResponseEntity.send(
      res,
      error.statusCode || 500,
      error.message || "Failed to delete class"
    );
  }
}

module.exports = {
  createClass,
  getAllClasses,
  getClassById,
  updateClass,
  activateClass,
  deactivateClass,
  deleteClass,
};
