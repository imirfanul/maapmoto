CREATE TABLE `product_charts` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`brand` text NOT NULL,
	`size_rows` text NOT NULL,
	`updated` integer NOT NULL,
	`revision` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `product_charts_owner` ON `product_charts` (`owner_id`,`updated`);