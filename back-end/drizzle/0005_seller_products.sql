ALTER TABLE `products` ADD `status` text NOT NULL DEFAULT 'draft';
ALTER TABLE `products` ADD `updated_at` integer NOT NULL DEFAULT 0;
UPDATE `products` SET `status` = 'published' WHERE `active` = 1;

ALTER TABLE `variants` ADD `archived_at` integer;
ALTER TABLE `product_images` ADD `storage_key` text;
ALTER TABLE `product_images` ADD `cutout_key` text;

CREATE TABLE `product_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`user_id` text NOT NULL,
	`action` text NOT NULL,
	`detail` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
