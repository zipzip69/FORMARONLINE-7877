CREATE TABLE `contact_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`phone` text,
	`subject` text NOT NULL,
	`message` text NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`privacy_version` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `contact_requests_created_idx` ON `contact_requests` (`created_at`);--> statement-breakpoint
CREATE INDEX `contact_requests_email_created_idx` ON `contact_requests` (`email`,`created_at`);--> statement-breakpoint
CREATE TABLE `content_pages` (
	`slug` text NOT NULL,
	`revision` integer NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`approved_at` integer,
	PRIMARY KEY(`slug`, `revision`),
	CONSTRAINT "content_pages_approval" CHECK("content_pages"."status" <> 'published' OR "content_pages"."approved_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX `content_pages_status_idx` ON `content_pages` (`status`);--> statement-breakpoint
CREATE TABLE `courses` (
	`slug` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`modality` text,
	`duration_hours` integer,
	`location` text,
	`availability` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`approved_at` integer,
	`editorial_note` text,
	CONSTRAINT "courses_publication_requires_approval" CHECK("courses"."status" <> 'published' OR "courses"."approved_at" IS NOT NULL)
);
--> statement-breakpoint
CREATE INDEX `courses_status_idx` ON `courses` (`status`);