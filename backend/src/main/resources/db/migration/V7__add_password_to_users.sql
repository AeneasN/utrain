-- V7__add_password_to_users.sql

-- Add password_hash column to users table
-- Using VARCHAR(255) to accommodate bcrypt hashes which are 60 characters
ALTER TABLE users ADD COLUMN password_hash VARCHAR(255);

-- Note: password_hash is nullable to allow for existing users
-- You may want to make it required later with a migration

