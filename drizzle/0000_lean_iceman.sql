CREATE TABLE `closes` (
	`day` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`quotes` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `research` (
	`owner` text PRIMARY KEY NOT NULL,
	`list` text NOT NULL,
	`inputs` text NOT NULL
);
