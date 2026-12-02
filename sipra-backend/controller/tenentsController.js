const prisma = require("../util/prisma");
const ResponseEntity = require("../util/responseEntity");
const {
    extractTenantMetadata,
    buildDefaultTenantConfig,
    writeTenantConfig,
    readTenantConfig,
    deleteTenantConfig,
} = require("../util/tenantConfigStorage");

const SUBDOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,98}[a-z0-9])?$/;

const TENANT_INCLUDE = {
    memberships: {
        include: {
            role: {
                select: { id: true, name: true },
            },
            user: {
                select: {
                    id: true,
                    fName: true,
                    lName: true,
                    phone: true,
                    email: true,
                    teacher: true,
                },
            },
        },
    },
};

function normalizeSubdomain(value) {
    return String(value || "")
        .trim()
        .toLowerCase();
}

/**
 * Ensures the authenticated user has a registered Teacher profile.
 */
async function requireTeacherProfile(userId) {
    const teacher = await prisma.teacher.findUnique({
        where: { id: userId },
    });

    if (!teacher) {
        const err = new Error(
            "Only registered teachers can manage tenants. Please register your teacher profile first."
        );
        err.statusCode = 403;
        throw err;
    }

    return teacher;
}

/**
 * Ensures the tenant exists and the user belongs to it.
 */
function assertTenantAccess(tenant, userId) {
    if (!tenant) {
        const err = new Error("Tenant not found");
        err.statusCode = 404;
        throw err;
    }

    const isMember = tenant.memberships.some((m) => m.userId === userId);
    if (!isMember) {
        const err = new Error("You do not have access to this tenant");
        err.statusCode = 403;
        throw err;
    }

    return tenant;
}

/**
 * Ensures the tenant exists (by ID) and the user belongs to it.
 */
async function findAuthorizedTenant(tenantId, userId) {
    const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: TENANT_INCLUDE,
    });

    return assertTenantAccess(tenant, userId);
}

/**
 * Ensures the tenant exists (by subdomain) and the user belongs to it.
 */
async function findAuthorizedTenantBySubdomain(subdomain, userId) {
    const normalized = normalizeSubdomain(subdomain);
    if (!normalized) {
        const err = new Error("Subdomain is required");
        err.statusCode = 400;
        throw err;
    }

    const tenant = await prisma.tenant.findUnique({
        where: { subdomain: normalized },
        include: TENANT_INCLUDE,
    });

    return assertTenantAccess(tenant, userId);
}

/**
 * Syncs core tenant metadata into the tenant's JSON config file.
 */
async function syncTenantConfigMetadata(tenant) {
    if (!tenant?.configPath) return;
    let currentConfig;
    try {
        currentConfig = await readTenantConfig(tenant.configPath);
    } catch (err) {
        if (err.statusCode === 404) {
            currentConfig = buildDefaultTenantConfig(tenant);
        } else {
            throw err;
        }
    }

    const updatedConfig = {
        ...currentConfig,
        ...extractTenantMetadata(tenant),
        updatedAt: new Date().toISOString(),
    };
    await writeTenantConfig(tenant.configPath, updatedConfig);
}

/**
 * Checks whether a subdomain is in the reserved_subdomains table.
 */
async function findReservedSubdomain(subdomain) {
    return prisma.reservedSubdomain.findUnique({
        where: { subdomain },
        select: { id: true, subdomain: true, reason: true },
    });
}

/**
 * GET /api/tenants/check-availability?name=...&subdomain=...
 * Checks whether a tenant name and/or subdomain is available (including reserved subdomains).
 */
async function checkAvailability(req, res) {
    try {
        const rawName = req.query.name ? String(req.query.name).trim() : null;
        const rawSubdomain = req.query.subdomain ? normalizeSubdomain(req.query.subdomain) : null;

        if (!rawName && !rawSubdomain) {
            return ResponseEntity.badRequest(
                res,
                "Provide at least one query parameter: name or subdomain"
            );
        }

        if (rawSubdomain && !SUBDOMAIN_REGEX.test(rawSubdomain)) {
            return ResponseEntity.badRequest(
                res,
                "Subdomain must be 3-100 characters using lowercase letters, numbers, and hyphens"
            );
        }

        const [existingName, existingSubdomain, reservedSubdomain] = await Promise.all([
            rawName
                ? prisma.tenant.findFirst({ where: { name: rawName }, select: { id: true } })
                : null,
            rawSubdomain
                ? prisma.tenant.findUnique({ where: { subdomain: rawSubdomain }, select: { id: true } })
                : null,
            rawSubdomain ? findReservedSubdomain(rawSubdomain) : null,
        ]);

        const nameAvailable = rawName ? !existingName : null;
        const subdomainAvailable = rawSubdomain ? !existingSubdomain && !reservedSubdomain : null;
        const available =
            (nameAvailable === null || nameAvailable) &&
            (subdomainAvailable === null || subdomainAvailable);

        return ResponseEntity.ok(res, "Availability checked successfully", {
            available,
            ...(rawName ? { name: rawName, nameAvailable } : {}),
            ...(rawSubdomain
                ? {
                    subdomain: rawSubdomain,
                    subdomainAvailable,
                    reserved: Boolean(reservedSubdomain),
                }
                : {}),
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to check availability");
    }
}

/**
 * POST /api/tenants
 * Creates a new tenant and associates the authenticated teacher as OWNER.
 * Enforces: one teacher can create only one tenant, and subdomain cannot be reserved.
 */
async function createTenant(req, res) {
    try {
        await requireTeacherProfile(req.user.id);

        const existingMembership = await prisma.tenantMembership.findFirst({
            where: { userId: req.user.id },
            select: { id: true, tenantId: true },
        });

        if (existingMembership) {
            return ResponseEntity.conflict(res, "A teacher can only create one tenant");
        }

        const { name, subdomain, subject, isTrial, isSubscribed, nextPaymentDate } = req.body || {};

        if (!name || !subdomain) {
            return ResponseEntity.badRequest(res, "name and subdomain are required");
        }

        const trimmedName = String(name).trim();
        const normalizedSubdomain = normalizeSubdomain(subdomain);

        if (!SUBDOMAIN_REGEX.test(normalizedSubdomain)) {
            return ResponseEntity.badRequest(
                res,
                "Subdomain must be 3-100 characters using lowercase letters, numbers, and hyphens"
            );
        }

        const reserved = await findReservedSubdomain(normalizedSubdomain);
        if (reserved) {
            return ResponseEntity.conflict(
                res,
                "This subdomain is reserved and cannot be used"
            );
        }

        const existing = await prisma.tenant.findFirst({
            where: {
                OR: [{ subdomain: normalizedSubdomain }, { name: trimmedName }],
            },
            select: { id: true, subdomain: true, name: true },
        });

        if (existing) {
            const conflictField =
                existing.subdomain === normalizedSubdomain ? "subdomain" : "name";
            return ResponseEntity.conflict(res, `A tenant with this ${conflictField} already exists`);
        }

        const tenant = await prisma.$transaction(async (tx) => {
            let ownerRole = await tx.role.findFirst({
                where: { name: "OWNER" },
            });

            if (!ownerRole) {
                ownerRole = await tx.role.create({
                    data: {
                        name: "OWNER",
                        description: "Tenant owner / primary teacher",
                        isSystem: true,
                    },
                });
            }

            const created = await tx.tenant.create({
                data: {
                    name: trimmedName,
                    subdomain: normalizedSubdomain,
                    subject: subject ? String(subject).trim() : null,
                    isTrial: isTrial !== undefined ? Boolean(isTrial) : true,
                    isSubscribed: isSubscribed !== undefined ? Boolean(isSubscribed) : false,
                    nextPaymentDate: nextPaymentDate ? new Date(nextPaymentDate) : null,
                    status: "ACTIVE",
                },
            });

            const configPath = `configs/tenants/${created.id}.json`;
            await tx.tenant.update({
                where: { id: created.id },
                data: { configPath },
            });

            await tx.tenantMembership.create({
                data: {
                    userId: req.user.id,
                    tenantId: created.id,
                    roleId: ownerRole.id,
                    status: "ACTIVE",
                },
            });

            return tx.tenant.findUnique({
                where: { id: created.id },
                include: TENANT_INCLUDE,
            });
        });

        const initialConfig = buildDefaultTenantConfig(tenant, req.body || {});
        await writeTenantConfig(tenant.configPath, initialConfig);

        return ResponseEntity.created(res, "Tenant created successfully", {
            tenant,
            config: initialConfig,
        });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to create tenant"
        );
    }
}

/**
 * GET /api/tenants
 * Lists all tenants associated with the authenticated teacher.
 */
async function listMyTenants(req, res) {
    try {
        const page = Math.max(1, Number(req.query.page || 1));
        const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
        const skip = (page - 1) * limit;

        const where = {
            memberships: {
                some: { userId: req.user.id },
            },
            ...(req.query.status ? { status: String(req.query.status).toUpperCase() } : {}),
        };

        const [tenants, total] = await Promise.all([
            prisma.tenant.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" },
                include: TENANT_INCLUDE,
            }),
            prisma.tenant.count({ where }),
        ]);

        return ResponseEntity.ok(res, "Tenants fetched successfully", {
            tenants,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        return ResponseEntity.serverError(res, error.message || "Failed to fetch tenants");
    }
}

/**
 * GET /api/tenants/:id
 */
async function getTenantById(req, res) {
    try {
        const tenant = await findAuthorizedTenant(req.params.id, req.user.id);
        return ResponseEntity.ok(res, "Tenant fetched successfully", { tenant });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to fetch tenant"
        );
    }
}

/**
 * GET /api/tenants/subdomain/:subdomain
 * Fetches basic non-confidential tenant data and teacher details by subdomain.
 */
async function getTenantBySubdomain(req, res) {
    try {
        const normalized = normalizeSubdomain(req.params.subdomain);
        if (!normalized) {
            return ResponseEntity.badRequest(res, "Subdomain is required");
        }

        const tenant = await prisma.tenant.findUnique({
            where: { subdomain: normalized },
            select: {
                id: true,
                name: true,
                subdomain: true,
                subject: true,
                status: true,
                memberships: {
                    where: {
                        status: "ACTIVE",
                        user: { teacher: { isNot: null } },
                    },
                    select: {
                        role: { select: { name: true } },
                        user: {
                            select: {
                                id: true,
                                fName: true,
                                lName: true,
                                teacher: {
                                    select: {
                                        profileImage: true,
                                        coverImage: true,
                                        qualifications: true,
                                        bio: true,
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!tenant) {
            return ResponseEntity.notFound(res, "Tenant not found");
        }

        const teachers = tenant.memberships
            .filter((m) => m.user?.teacher)
            .map((m) => ({
                id: m.user.id,
                fName: m.user.fName,
                lName: m.user.lName,
                role: m.role?.name || null,
                profileImage: m.user.teacher.profileImage,
                coverImage: m.user.teacher.coverImage,
                qualifications: m.user.teacher.qualifications,
                bio: m.user.teacher.bio,
            }));

        return ResponseEntity.ok(res, "Tenant details fetched successfully", {
            tenant: {
                id: tenant.id,
                name: tenant.name,
                subdomain: tenant.subdomain,
                subject: tenant.subject,
                status: tenant.status,
                teachers,
            },
        });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to fetch tenant details"
        );
    }
}

/**
 * PUT / PATCH /api/tenants/:id
 */
async function updateTenant(req, res) {
    try {
        const existing = await findAuthorizedTenant(req.params.id, req.user.id);
        const { name, subdomain, subject, isTrial, isSubscribed, nextPaymentDate } = req.body || {};

        const data = {};

        if (name !== undefined) {
            const trimmedName = String(name).trim();
            if (!trimmedName) {
                return ResponseEntity.badRequest(res, "name cannot be empty");
            }
            if (trimmedName !== existing.name) {
                const nameTaken = await prisma.tenant.findFirst({
                    where: { name: trimmedName, NOT: { id: existing.id } },
                    select: { id: true },
                });
                if (nameTaken) {
                    return ResponseEntity.conflict(res, "A tenant with this name already exists");
                }
            }
            data.name = trimmedName;
        }

        if (subdomain !== undefined) {
            const normalized = normalizeSubdomain(subdomain);
            if (!SUBDOMAIN_REGEX.test(normalized)) {
                return ResponseEntity.badRequest(
                    res,
                    "Subdomain must be 3-100 characters using lowercase letters, numbers, and hyphens"
                );
            }
            if (normalized !== existing.subdomain) {
                const reserved = await findReservedSubdomain(normalized);
                if (reserved) {
                    return ResponseEntity.conflict(res, "This subdomain is reserved and cannot be used");
                }
                const subTaken = await prisma.tenant.findUnique({
                    where: { subdomain: normalized },
                    select: { id: true },
                });
                if (subTaken) {
                    return ResponseEntity.conflict(res, "A tenant with this subdomain already exists");
                }
            }
            data.subdomain = normalized;
        }

        if (subject !== undefined) {
            data.subject = subject ? String(subject).trim() : null;
        }
        if (isTrial !== undefined) {
            data.isTrial = Boolean(isTrial);
        }
        if (isSubscribed !== undefined) {
            data.isSubscribed = Boolean(isSubscribed);
        }
        if (nextPaymentDate !== undefined) {
            data.nextPaymentDate = nextPaymentDate ? new Date(nextPaymentDate) : null;
        }

        if (Object.keys(data).length === 0) {
            return ResponseEntity.badRequest(res, "At least one updatable field must be provided");
        }

        const tenant = await prisma.tenant.update({
            where: { id: existing.id },
            data,
            include: TENANT_INCLUDE,
        });

        await syncTenantConfigMetadata(tenant);

        return ResponseEntity.ok(res, "Tenant updated successfully", { tenant });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to update tenant"
        );
    }
}

/**
 * DELETE /api/tenants/:id
 */
async function deleteTenant(req, res) {
    try {
        const existing = await findAuthorizedTenant(req.params.id, req.user.id);

        await prisma.tenant.delete({
            where: { id: existing.id },
        });
        await deleteTenantConfig(existing.configPath);

        return ResponseEntity.ok(res, "Tenant deleted successfully");
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to delete tenant"
        );
    }
}

/**
 * Shared helper for enabling/disabling a tenant via status.
 */
async function setTenantStatus(req, res, status) {
    try {
        const existing = await findAuthorizedTenant(req.params.id, req.user.id);

        const tenant = await prisma.tenant.update({
            where: { id: existing.id },
            data: { status },
            include: TENANT_INCLUDE,
        });

        await syncTenantConfigMetadata(tenant);

        const action = status === "ACTIVE" ? "enabled" : "disabled";
        return ResponseEntity.ok(res, `Tenant ${action} successfully`, { tenant });
    } catch (error) {
        const action = status === "ACTIVE" ? "enable" : "disable";
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || `Failed to ${action} tenant`
        );
    }
}

/**
 * PATCH /api/tenants/:id/enable
 */
async function enableTenant(req, res) {
    return setTenantStatus(req, res, "ACTIVE");
}

/**
 * PATCH /api/tenants/:id/disable
 */
async function disableTenant(req, res) {
    return setTenantStatus(req, res, "DISABLED");
}

/**
 * GET /api/tenants/:subdomain/config
 * Reads the tenant's JSON config file (custom UI layout & package info) by subdomain.
 */
async function getTenantConfig(req, res) {
    try {
        const existing = await findAuthorizedTenantBySubdomain(req.params.subdomain, req.user.id);
        const config = await readTenantConfig(existing.configPath);

        return ResponseEntity.ok(res, "Tenant config fetched successfully", {
            configPath: existing.configPath,
            config,
        });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to fetch tenant config"
        );
    }
}

/**
 * PUT / PATCH /api/tenants/:id/config
 * Updates the tenant's JSON config file (uiLayout, packageInfo, or custom fields).
 */
async function updateTenantConfig(req, res) {
    try {
        const existing = await findAuthorizedTenant(req.params.id, req.user.id);
        const body = req.body || {};

        if (Object.keys(body).length === 0) {
            return ResponseEntity.badRequest(res, "Config update payload cannot be empty");
        }

        let currentConfig;
        try {
            currentConfig = await readTenantConfig(existing.configPath);
        } catch (err) {
            if (err.statusCode === 404) {
                currentConfig = buildDefaultTenantConfig(existing);
            } else {
                throw err;
            }
        }

        const configPath = existing.configPath || `configs/tenants/${existing.id}.json`;
        if (!existing.configPath) {
            await prisma.tenant.update({
                where: { id: existing.id },
                data: { configPath },
            });
        }

        const updatedConfig = {
            ...currentConfig,
            ...body,
            ...extractTenantMetadata(existing),
            uiLayout:
                body.uiLayout && typeof body.uiLayout === "object"
                    ? { ...(currentConfig.uiLayout || {}), ...body.uiLayout }
                    : currentConfig.uiLayout,
            packageInfo:
                body.packageInfo && typeof body.packageInfo === "object"
                    ? { ...(currentConfig.packageInfo || {}), ...body.packageInfo }
                    : currentConfig.packageInfo,
            updatedAt: new Date().toISOString(),
        };

        await writeTenantConfig(configPath, updatedConfig);

        return ResponseEntity.ok(res, "Tenant config updated successfully", {
            configPath,
            config: updatedConfig,
        });
    } catch (error) {
        return ResponseEntity.send(
            res,
            error.statusCode || 500,
            error.message || "Failed to update tenant config"
        );
    }
}

module.exports = {
    checkAvailability,
    createTenant,
    listMyTenants,
    getTenantById,
    getTenantBySubdomain,
    updateTenant,
    deleteTenant,
    enableTenant,
    disableTenant,
    getTenantConfig,
    updateTenantConfig,
};
