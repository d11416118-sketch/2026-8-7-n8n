CREATE TABLE `ai_support_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`buyer_account` text NOT NULL,
	`session_id` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_ai_support_logs_created_at` ON `ai_support_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_ai_support_logs_session` ON `ai_support_logs` (`session_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`buyer_account` text NOT NULL,
	`customer_name` text NOT NULL,
	`customer_email` text NOT NULL,
	`customer_phone` text NOT NULL,
	`delivery_address` text NOT NULL,
	`total` integer NOT NULL,
	`items` text NOT NULL,
	`idempotency_key` text NOT NULL,
	`status` text DEFAULT 'awaiting_shipment' NOT NULL,
	`automation_status` text DEFAULT 'fallback' NOT NULL,
	`automation_reference` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_orders_idempotency_key` ON `orders` (`idempotency_key`);--> statement-breakpoint
CREATE INDEX `idx_orders_buyer_account` ON `orders` (`buyer_account`);--> statement-breakpoint
CREATE INDEX `idx_orders_status_created_at` ON `orders` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `support_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`thread_id` text NOT NULL,
	`sender_role` text NOT NULL,
	`sender_account` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`thread_id`) REFERENCES `support_threads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_support_messages_thread_created_at` ON `support_messages` (`thread_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `support_threads` (
	`id` text PRIMARY KEY NOT NULL,
	`buyer_account` text NOT NULL,
	`buyer_name` text NOT NULL,
	`seller_account` text NOT NULL,
	`store_id` text NOT NULL,
	`subject` text NOT NULL,
	`product_id` text,
	`product_name` text,
	`status` text DEFAULT 'open' NOT NULL,
	`last_message_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_support_threads_buyer` ON `support_threads` (`buyer_account`,`last_message_at`);--> statement-breakpoint
CREATE INDEX `idx_support_threads_seller_status` ON `support_threads` (`seller_account`,`status`,`last_message_at`);