CREATE TABLE `report_comments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`report_id` integer NOT NULL,
	`parent_id` integer,
	`author_name` text NOT NULL,
	`content` text NOT NULL,
	`ip_hash` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`report_id`) REFERENCES `user_reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_comments_report_time` ON `report_comments` (`report_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_comments_ip_time` ON `report_comments` (`ip_hash`,`created_at`);