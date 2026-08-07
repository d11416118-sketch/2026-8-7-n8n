CREATE TABLE `seller_products` (
	`id` text PRIMARY KEY NOT NULL,
	`store_id` text NOT NULL,
	`created_by` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`price` integer NOT NULL,
	`stock` integer NOT NULL,
	`accent` text NOT NULL,
	`eyebrow` text NOT NULL,
	`description` text NOT NULL,
	`features` text NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_seller_products_created_by` ON `seller_products` (`created_by`);--> statement-breakpoint
CREATE INDEX `idx_seller_products_status` ON `seller_products` (`status`);