/*
  Warnings:

  - You are about to drop the column `is_verified_email` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `is_verified_phone` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE `users` DROP COLUMN `is_verified_email`,
    DROP COLUMN `is_verified_phone`,
    ADD COLUMN `is_verified` BOOLEAN NOT NULL DEFAULT false;
