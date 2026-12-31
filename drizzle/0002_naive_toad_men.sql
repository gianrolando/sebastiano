CREATE TABLE `admin_attempts` (
	`bucket` text PRIMARY KEY NOT NULL,
	`attempts` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `admin_config` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `admin_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`principal_hash` text NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cultural_cases` (
	`id` text PRIMARY KEY NOT NULL,
	`analysis_id` text NOT NULL,
	`relationship` text NOT NULL,
	`place_key` text NOT NULL,
	`behavior` text NOT NULL,
	`register` text NOT NULL,
	`interpretation` text NOT NULL,
	`alternative` text NOT NULL,
	`humor` text NOT NULL,
	`caution` text NOT NULL,
	`evidence_count` integer NOT NULL,
	`state` text NOT NULL,
	`created_at` integer NOT NULL,
	`reviewed_at` integer,
	FOREIGN KEY (`analysis_id`) REFERENCES `analysis_receipts`(`id`) ON UPDATE no action ON DELETE no action
);
