/*
  Warnings:

  - You are about to drop the column `is_active` on the `tenants` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `tenants` DROP COLUMN `is_active`;

-- CreateTable
CREATE TABLE `reserved_subdomains` (
    `id` CHAR(36) NOT NULL,
    `subdomain` VARCHAR(100) NOT NULL,
    `reason` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `reserved_subdomains_subdomain_key`(`subdomain`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
