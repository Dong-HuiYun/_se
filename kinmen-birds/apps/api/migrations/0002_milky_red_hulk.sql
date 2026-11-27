CREATE TABLE `ai_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_ai_ip_time` ON `ai_requests` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_ai_time` ON `ai_requests` (`created_at`);