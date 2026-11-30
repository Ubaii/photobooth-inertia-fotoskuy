-- LEGACY PROTOTYPE ONLY: do not import for the current Fotoskuy application.
-- The current LDR backend is created by Laravel migrations and uses
-- fotoskuy_ldr_* tables. This legacy schema is retained only for reference.
--
-- Fotoskuy LDR Room schema for MySQL/MariaDB (XAMPP).
-- Run Laravel migrations first so the `users` table exists.

CREATE DATABASE IF NOT EXISTS `fotoskuy`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `fotoskuy`;

CREATE TABLE IF NOT EXISTS `ldr_rooms` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_code` VARCHAR(12) NOT NULL,
  `owner_user_id` BIGINT UNSIGNED NULL,
  `status` ENUM('waiting', 'active', 'closed', 'expired') NOT NULL DEFAULT 'waiting',
  `max_participants` TINYINT UNSIGNED NOT NULL DEFAULT 2,
  `expires_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ldr_rooms_room_code_unique` (`room_code`),
  KEY `ldr_rooms_owner_user_id_index` (`owner_user_id`),
  KEY `ldr_rooms_status_expires_at_index` (`status`, `expires_at`),
  CONSTRAINT `ldr_rooms_owner_user_id_foreign`
    FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ldr_room_participants` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_id` BIGINT UNSIGNED NOT NULL,
  `user_id` BIGINT UNSIGNED NULL,
  `display_name` VARCHAR(24) NOT NULL,
  `role` ENUM('host', 'guest') NOT NULL DEFAULT 'guest',
  `status` ENUM('joined', 'left', 'banned') NOT NULL DEFAULT 'joined',
  `access_token_hash` CHAR(64) NULL,
  `joined_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen_at` TIMESTAMP NULL DEFAULT NULL,
  `left_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ldr_participants_room_token_unique` (`room_id`, `access_token_hash`),
  KEY `ldr_participants_user_id_index` (`user_id`),
  KEY `ldr_participants_room_status_index` (`room_id`, `status`),
  CONSTRAINT `ldr_participants_room_id_foreign`
    FOREIGN KEY (`room_id`) REFERENCES `ldr_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ldr_participants_user_id_foreign`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ldr_room_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_id` BIGINT UNSIGNED NOT NULL,
  `status` ENUM('waiting', 'countdown', 'capturing', 'completed', 'cancelled')
    NOT NULL DEFAULT 'waiting',
  `sequence_no` INT UNSIGNED NOT NULL DEFAULT 0,
  `started_at` TIMESTAMP NULL DEFAULT NULL,
  `finished_at` TIMESTAMP NULL DEFAULT NULL,
  `settings` JSON NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `ldr_sessions_room_status_index` (`room_id`, `status`),
  CONSTRAINT `ldr_sessions_room_id_foreign`
    FOREIGN KEY (`room_id`) REFERENCES `ldr_rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ldr_room_events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` BIGINT UNSIGNED NOT NULL,
  `sequence_no` INT UNSIGNED NOT NULL,
  `participant_id` BIGINT UNSIGNED NULL,
  `event_type` VARCHAR(40) NOT NULL,
  `payload` JSON NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ldr_events_session_sequence_unique` (`session_id`, `sequence_no`),
  KEY `ldr_events_participant_id_index` (`participant_id`),
  CONSTRAINT `ldr_events_session_id_foreign`
    FOREIGN KEY (`session_id`) REFERENCES `ldr_room_sessions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ldr_events_participant_id_foreign`
    FOREIGN KEY (`participant_id`) REFERENCES `ldr_room_participants` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ldr_room_captures` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` BIGINT UNSIGNED NOT NULL,
  `participant_id` BIGINT UNSIGNED NOT NULL,
  `sequence_no` INT UNSIGNED NOT NULL,
  `storage_path` VARCHAR(512) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `filter_id` VARCHAR(64) NULL,
  `effect_id` VARCHAR(64) NULL,
  `metadata` JSON NULL,
  `captured_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ldr_captures_session_sequence_participant_unique`
    (`session_id`, `sequence_no`, `participant_id`),
  CONSTRAINT `ldr_captures_session_id_foreign`
    FOREIGN KEY (`session_id`) REFERENCES `ldr_room_sessions` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ldr_captures_participant_id_foreign`
    FOREIGN KEY (`participant_id`) REFERENCES `ldr_room_participants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
