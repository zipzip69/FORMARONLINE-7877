CREATE TABLE `portal_mfa_sessions` (
	`session_id` text PRIMARY KEY NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `portal_session`(`id`) ON UPDATE no action ON DELETE cascade
);
