CREATE TABLE `eco_alerts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`category` text NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`location_hint` text,
	`description` text NOT NULL,
	`photo_key` text,
	`reporter_name` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`volunteer_note` text,
	`ip_hash` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_eco_status` ON `eco_alerts` (`status`);--> statement-breakpoint
CREATE INDEX `idx_eco_ip_time` ON `eco_alerts` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `live_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`author_name` text NOT NULL,
	`message` text NOT NULL,
	`bird_slug` text,
	`bird_name_zh` text,
	`location_name` text,
	`lat` real,
	`lng` real,
	`ip_hash` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_live_msg_time` ON `live_messages` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_live_msg_ip` ON `live_messages` (`ip_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `spot_checkins` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`location_name` text NOT NULL,
	`bird_slug` text,
	`bird_name_zh` text,
	`nickname` text NOT NULL,
	`note` text,
	`ip_hash` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_checkin_loc_time` ON `spot_checkins` (`location_name`,`created_at`);--> statement-breakpoint
CREATE INDEX `idx_checkin_ip_time` ON `spot_checkins` (`ip_hash`,`created_at`);