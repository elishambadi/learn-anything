CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`topic_id` text,
	`lesson_id` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`lesson_id`) REFERENCES `lessons`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `events_name_created_idx` ON `events` (`name`,`created_at`);--> statement-breakpoint
CREATE INDEX `events_topic_idx` ON `events` (`topic_id`);--> statement-breakpoint
ALTER TABLE `lessons` DROP COLUMN `closing_json`;--> statement-breakpoint
ALTER TABLE `lessons` DROP COLUMN `comparison_json`;--> statement-breakpoint
ALTER TABLE `lessons` DROP COLUMN `real_world_json`;