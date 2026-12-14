CREATE TABLE `badge_awards` (
	`id` text PRIMARY KEY NOT NULL,
	`topic_id` text NOT NULL,
	`attempt_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text NOT NULL,
	`criteria` text NOT NULL,
	`score` integer NOT NULL,
	`total` integer NOT NULL,
	`recipient_type` text NOT NULL,
	`recipient_identity` text NOT NULL,
	`recipient_salt` text,
	`recipient_hashed` integer DEFAULT false NOT NULL,
	`issued_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `badge_awards_topic_idx` ON `badge_awards` (`topic_id`);--> statement-breakpoint
CREATE INDEX `badge_awards_issued_idx` ON `badge_awards` (`issued_at`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`display_name` text NOT NULL,
	`email` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
