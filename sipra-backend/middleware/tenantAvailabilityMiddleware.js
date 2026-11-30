const prisma = require("../util/prisma");
const ResponseEntity = require("../util/responseEntity");

const TRIAL_DURATION_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Express middleware that verifies the target tenant (resolved via X-Tenant-Subdomain header)
 * exists, is ACTIVE, and is either within its 14-day trial period (createdAt + 14 days)
 * or has an active subscription before nextPaymentDate.
 */
async function checkTenantAvailability(req, res, next) {
  try {
    const headerSubdomain =
      typeof req.headers["x-tenant-subdomain"] === "string" &&
      req.headers["x-tenant-subdomain"].trim()
        ? req.headers["x-tenant-subdomain"].trim().toLowerCase()
        : null;

    const rawSubdomain =
      headerSubdomain ||
      req.tenantSubdomain ||
      (req.params?.subdomain ? String(req.params.subdomain).trim().toLowerCase() : null);

    if (!rawSubdomain) {
      return ResponseEntity.badRequest(res, "X-Tenant-Subdomain header is required");
    }

    const tenant = await prisma.tenant.findUnique({
      where: { subdomain: rawSubdomain },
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
    req.tenantSubdomain = tenant.subdomain;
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
