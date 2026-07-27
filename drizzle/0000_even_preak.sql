CREATE TABLE `user_states` (
	`owner_email` text PRIMARY KEY NOT NULL,
	`payload` text NOT NULL,
	`updated_at` integer NOT NULL
);
