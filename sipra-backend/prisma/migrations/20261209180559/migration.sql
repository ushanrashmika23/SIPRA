-- AlterTable
ALTER TABLE `classes` ADD COLUMN `class_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0.00;

-- AlterTable
ALTER TABLE `teachers` MODIFY `profile_image` TEXT NULL,
    MODIFY `cover_image` TEXT NULL;
