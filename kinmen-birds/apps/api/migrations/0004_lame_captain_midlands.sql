CREATE TABLE `quiz_scores` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nickname` text NOT NULL,
	`score` integer NOT NULL,
	`total` integer NOT NULL,
	`time_ms` integer NOT NULL,
	`ip_hash` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_quiz_rank` ON `quiz_scores` (`score`,`time_ms`);--> statement-breakpoint
CREATE INDEX `idx_quiz_ip_time` ON `quiz_scores` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `report_likes` (
	`report_id` integer NOT NULL,
	`ip_hash` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`report_id`, `ip_hash`),
	FOREIGN KEY (`report_id`) REFERENCES `user_reports`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_report_likes_report` ON `report_likes` (`report_id`);