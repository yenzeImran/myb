CREATE TABLE `debt` (
	`id` text PRIMARY KEY NOT NULL,
	`organization_id` text NOT NULL,
	`type` text NOT NULL,
	`counterparty` text NOT NULL,
	`description` text,
	`amount` real NOT NULL,
	`amount_paid` real DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'outstanding' NOT NULL,
	`due_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`organization_id`) REFERENCES `organization`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `debt_org_idx` ON `debt` (`organization_id`);