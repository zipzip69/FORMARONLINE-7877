CREATE TABLE `admin_audit` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`target` text NOT NULL,
	`at` integer NOT NULL,
	FOREIGN KEY (`actor`) REFERENCES `portal_user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `cms_menu` (
	`id` text PRIMARY KEY NOT NULL,
	`draft` text NOT NULL,
	`live` text
);
--> statement-breakpoint
CREATE TABLE `cms_pages` (
	`path` text PRIMARY KEY NOT NULL,
	`draft` text NOT NULL,
	`live` text,
	`archived` integer DEFAULT false NOT NULL,
	`revision` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cms_versions` (
	`path` text NOT NULL,
	`revision` integer NOT NULL,
	`at` integer NOT NULL,
	`content` text NOT NULL,
	PRIMARY KEY(`path`, `revision`),
	FOREIGN KEY (`path`) REFERENCES `cms_pages`(`path`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `cms_course_drafts` (
	`slug` text PRIMARY KEY NOT NULL,
	`content` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `portal_suspended` (
	`user_id` text PRIMARY KEY NOT NULL,
	`at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `portal_user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `portal_trainer_classes` (
	`user_id` text NOT NULL,
	`class_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`exceptions` text NOT NULL,
	PRIMARY KEY(`user_id`, `class_id`),
	FOREIGN KEY (`user_id`) REFERENCES `portal_user`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`class_id`) REFERENCES `portal_classes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`profile_id`) REFERENCES `portal_trainer_profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `portal_trainer_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`grants` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `portal_trainer_profiles_name_unique` ON `portal_trainer_profiles` (`name`);