-- V5__rename_days_to_sessions_and_update_schema.sql

-- Rename days table to sessions
ALTER TABLE days RENAME TO sessions;

-- Update foreign key references for sessions table
ALTER TABLE sessions RENAME CONSTRAINT days_pkey TO sessions_pkey;
DROP INDEX IF EXISTS idx_days_program_id;
CREATE INDEX idx_sessions_program_id ON sessions(program_id);

-- Update exercise_instances table
-- First, drop the old foreign key constraint
ALTER TABLE exercise_instances DROP CONSTRAINT IF EXISTS exercise_instances_day_id_fkey;
-- Rename day_id to session_id
ALTER TABLE exercise_instances RENAME COLUMN day_id TO session_id;
-- Add new foreign key constraint
ALTER TABLE exercise_instances ADD CONSTRAINT exercise_instances_session_id_fkey 
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
-- Rename target columns to starting values
ALTER TABLE exercise_instances RENAME COLUMN target_sets TO sets;
ALTER TABLE exercise_instances RENAME COLUMN target_reps TO reps;
ALTER TABLE exercise_instances RENAME COLUMN target_load TO load;
-- Update indexes
DROP INDEX IF EXISTS idx_exercise_instances_day_id;
CREATE INDEX idx_exercise_instances_session_id ON exercise_instances(session_id);

-- Update workout_sessions table
-- Drop old foreign key constraint
ALTER TABLE workout_sessions DROP CONSTRAINT IF EXISTS workout_sessions_day_id_fkey;
-- Rename day_id to session_id
ALTER TABLE workout_sessions RENAME COLUMN day_id TO session_id;
-- Add new foreign key constraint
ALTER TABLE workout_sessions ADD CONSTRAINT workout_sessions_session_id_fkey 
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
-- Update indexes
DROP INDEX IF EXISTS idx_workout_sessions_day_id;
CREATE INDEX idx_workout_sessions_session_id ON workout_sessions(session_id);

-- Add notes column to workout_entries for progress tracking
ALTER TABLE workout_entries ADD COLUMN notes TEXT;

