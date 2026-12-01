-- V10__add_muscle_groups_to_exercises.sql

-- Add muscle group columns to exercises table
-- Using INTEGER[] arrays to store muscle group IDs
ALTER TABLE exercises ADD COLUMN primary_muscle_groups INTEGER[];
ALTER TABLE exercises ADD COLUMN secondary_muscle_groups INTEGER[];

-- Create index for faster queries on muscle groups
CREATE INDEX idx_exercises_primary_muscle_groups ON exercises USING GIN(primary_muscle_groups);
CREATE INDEX idx_exercises_secondary_muscle_groups ON exercises USING GIN(secondary_muscle_groups);

