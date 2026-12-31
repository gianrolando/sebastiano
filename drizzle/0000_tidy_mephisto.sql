CREATE TABLE `analysis_receipts` (
	`id` text PRIMARY KEY NOT NULL,
	`relationship` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `learned_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`relationship` text NOT NULL,
	`lesson_key` text NOT NULL,
	`votes` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `report_feedback` (
	`analysis_id` text PRIMARY KEY NOT NULL,
	`rating` integer NOT NULL,
	`lesson_keys` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`analysis_id`) REFERENCES `analysis_receipts`(`id`) ON UPDATE no action ON DELETE no action
);
