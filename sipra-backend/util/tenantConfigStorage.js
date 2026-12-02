const fs = require("fs/promises");
const path = require("path");

const BACKEND_ROOT = path.resolve(__dirname, "..");
const TENANT_CONFIG_DIR = path.join(BACKEND_ROOT, "configs", "tenants");

/**
 * Resolves a stored relative configPath safely within TENANT_CONFIG_DIR.
 */
function resolveSafeConfigPath(relativePath) {
  if (!relativePath) {
    const err = new Error("Tenant config path is not set");
    err.statusCode = 404;
    throw err;
  }

  const resolved = path.resolve(BACKEND_ROOT, relativePath);
  if (!resolved.startsWith(TENANT_CONFIG_DIR + path.sep)) {
    const err = new Error("Invalid tenant config path");
    err.statusCode = 400;
    throw err;
  }

  return resolved;
}

/**
 * Extracts core tenant and owner metadata for the JSON config file.
 */
function extractTenantMetadata(tenant) {
  const ownerMembership =
    tenant.memberships?.find((m) => m.role?.name === "OWNER") ||
    tenant.memberships?.[0];
  const ownerUser = ownerMembership?.user || null;

  return {
    tenantId: tenant.id,
    name: tenant.name,
    subdomain: tenant.subdomain,
    subject: tenant.subject ?? null,
    status: tenant.status,
    isTrial: Boolean(tenant.isTrial),
    isSubscribed: Boolean(tenant.isSubscribed),
    nextPaymentDate: tenant.nextPaymentDate ?? null,
    createdAt: tenant.createdAt ?? null,
    owner: ownerUser
      ? {
          id: ownerUser.id,
          fName: ownerUser.fName,
          lName: ownerUser.lName,
          email: ownerUser.email ?? null,
          phone: ownerUser.phone ?? null,
          teacher: ownerUser.teacher
            ? {
                qualifications: ownerUser.teacher.qualifications ?? null,
                bio: ownerUser.teacher.bio ?? null,
              }
            : null,
        }
      : null,
  };
}

/**
 * Builds the default JSON config structure for a newly registered tenant.
 */
function buildDefaultTenantConfig(tenant, overrides = {}) {
  const uiLayout = {
    theme: "default",
    primaryColor: "#2563eb",
    logoUrl: null,
    bannerUrl: null,
    layout: "sidebar",
    sections: [],
    ...(overrides.uiLayout && typeof overrides.uiLayout === "object" ? overrides.uiLayout : {}),
  };

  const packageInfo = {
    planName: tenant.isTrial ? "TRIAL" : "STANDARD",
    features: [],
    limits: {
      maxClasses: 5,
      maxStudents: 100,
    },
    customPricing: null,
    ...(overrides.packageInfo && typeof overrides.packageInfo === "object"
      ? overrides.packageInfo
      : {}),
  };

  return {
    ...extractTenantMetadata(tenant),
    uiLayout,
    packageInfo,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Writes a tenant JSON config file to disk.
 */
async function writeTenantConfig(relativePath, configData) {
  const fullPath = resolveSafeConfigPath(relativePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, JSON.stringify(configData, null, 2), "utf-8");
  return configData;
}

/**
 * Reads and parses a tenant JSON config file from disk.
 */
async function readTenantConfig(relativePath) {
  const fullPath = resolveSafeConfigPath(relativePath);
  try {
    const raw = await fs.readFile(fullPath, "utf-8");
    return JSON.parse(raw);
  } catch (error) {
    if (error.code === "ENOENT") {
      const err = new Error("Tenant config file not found on server");
      err.statusCode = 404;
      throw err;
    }
    throw error;
  }
}

/**
 * Deletes a tenant JSON config file from disk if it exists.
 */
async function deleteTenantConfig(relativePath) {
  if (!relativePath) return;
  try {
    const fullPath = resolveSafeConfigPath(relativePath);
    await fs.unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}

module.exports = {
  extractTenantMetadata,
  buildDefaultTenantConfig,
  writeTenantConfig,
  readTenantConfig,
  deleteTenantConfig,
};
