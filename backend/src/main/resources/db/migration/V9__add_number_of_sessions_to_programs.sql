-- V9__add_number_of_sessions_to_programs.sql

-- Add number_of_sessions column to programs table
ALTER TABLE programs ADD COLUMN number_of_sessions INT;

-- Update existing programs with the count of their sessions
UPDATE programs p
SET number_of_sessions = (
    SELECT COUNT(*) 
    FROM sessions s 
    WHERE s.program_id = p.id
);

-- Set default for any programs without sessions
UPDATE programs SET number_of_sessions = 0 WHERE number_of_sessions IS NULL;

