-- V6__add_is_trainer_to_users.sql

-- Add is_trainer boolean column to users table
ALTER TABLE users ADD COLUMN is_trainer BOOLEAN NOT NULL DEFAULT false;

-- Update existing records based on role
UPDATE users SET is_trainer = true WHERE role = 'trainer';
UPDATE users SET is_trainer = false WHERE role = 'client';

-- Create index for faster lookups
CREATE INDEX idx_users_is_trainer ON users(is_trainer);

