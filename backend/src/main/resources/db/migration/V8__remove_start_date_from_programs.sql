-- V8__remove_start_date_from_programs.sql

-- Remove start_date column from programs table as it's redundant with created_at
ALTER TABLE programs DROP COLUMN IF EXISTS start_date;

