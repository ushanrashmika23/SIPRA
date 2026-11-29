const prisma = require("../util/prisma");
const ResponseEntity = require("../util/responseEntity");

const TRIAL_DURATION_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Express middleware that verifies the target tenant (from X-Tenant-ID, req.tenantId, or route params)
 * exists, is ACTIVE, and is either within its 14-day trial period (createdAt + 14 days)
 * or has an active subscription before nextPaymentDate.
 */
async function checkTenantAvailability(req, res, next) {
  try {
    const headerTenantId =
      typeof req.headers["x-tenant-id"] === "string" && req.headers["x-tenant-id"].trim()
        ? req.headers["x-tenant-id"].trim()
        : null;

    const tenantId =
      req.tenantId || headerTenantId || req.params?.tenantId || req.params?.id || null;

    if (!tenantId) {
      return ResponseEntity.badRequest(res, "X-Tenant-ID header is required");
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      return ResponseEntity.notFound(res, "Tenant not found");
    }

    if (tenant.status !== "ACTIVE") {
      return ResponseEntity.forbidden(res, "Tenant is currently disabled");
    }

    const now = new Date();
    const trialEndDate = new Date(tenant.createdAt.getTime() + TRIAL_DURATION_DAYS * MS_PER_DAY);
    const inTrialPeriod = Boolean(tenant.isTrial) && now < trialEndDate;

    const nextBillingDate = tenant.nextPaymentDate ? new Date(tenant.nextPaymentDate) : null;
    const hasValidSubscription =
      Boolean(tenant.isSubscribed) && nextBillingDate !== null && now < nextBillingDate;

    if (!inTrialPeriod && !hasValidSubscription) {
      if (tenant.isTrial && !tenant.isSubscribed) {
        return ResponseEntity.forbidden(
          res,
          "Tenant 14-day trial period has expired. Please subscribe to continue.",
          { trialEndDate }
        );
      }

      return ResponseEntity.forbidden(
        res,
        "Tenant subscription has expired or next billing date has passed.",
        { nextPaymentDate: nextBillingDate }
      );
    }

    req.tenantId = tenant.id;
    req.tenant = tenant;
    req.tenantAccess = {
      inTrialPeriod,
      trialEndDate,
      hasValidSubscription,
      nextPaymentDate: nextBillingDate,
    };

    return next();
  } catch (error) {
    return ResponseEntity.serverError(
      res,
      error.message || "Failed to verify tenant availability"
    );
  }
}

module.exports = {
  checkTenantAvailability,
  TRIAL_DURATION_DAYS,
};
