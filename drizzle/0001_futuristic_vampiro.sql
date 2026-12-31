CREATE TABLE `experience_cases` (
	`analysis_id` text PRIMARY KEY NOT NULL,
	`relationship` text NOT NULL,
	`pattern` text NOT NULL,
	`observation` text NOT NULL,
	`interpretation` text NOT NULL,
	`alternative` text NOT NULL,
	`lesson` text NOT NULL,
	`evidence_count` integer NOT NULL,
	`state` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`analysis_id`) REFERENCES `analysis_receipts`(`id`) ON UPDATE no action ON DELETE no action
);
