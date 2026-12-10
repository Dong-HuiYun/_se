CREATE TABLE `inat_live_sightings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`obs_id` integer NOT NULL,
	`bird_slug` text,
	`name_zh` text NOT NULL,
	`scientific_name` text NOT NULL,
	`observer_name` text NOT NULL,
	`observed_on` text NOT NULL,
	`place_guess` text,
	`lat` real,
	`lng` real,
	`obscured` integer DEFAULT false NOT NULL,
	`photo_url` text,
	`uri` text NOT NULL,
	`synced_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inat_live_sightings_obs_id_unique` ON `inat_live_sightings` (`obs_id`);--> statement-breakpoint
CREATE INDEX `idx_inat_live_date` ON `inat_live_sightings` (`observed_on`);