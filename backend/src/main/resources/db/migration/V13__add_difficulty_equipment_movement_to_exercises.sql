-- V13__add_difficulty_equipment_movement_to_exercises.sql

-- Add classification columns to the exercises table.
-- Each stores the integer ID of the corresponding enum value:
--   difficulty        -> com.utrain.trainer_app.enums.Difficulty
--   equipment         -> com.utrain.trainer_app.enums.Equipment
--   movement_pattern  -> com.utrain.trainer_app.enums.MovementPattern
-- Columns are nullable so existing exercises remain valid until classified.
ALTER TABLE exercises ADD COLUMN difficulty INTEGER;
ALTER TABLE exercises ADD COLUMN equipment INTEGER;
ALTER TABLE exercises ADD COLUMN movement_pattern INTEGER;

-- Indexes to support filtering exercises by these classifications.
CREATE INDEX idx_exercises_difficulty ON exercises(difficulty);
CREATE INDEX idx_exercises_equipment ON exercises(equipment);
CREATE INDEX idx_exercises_movement_pattern ON exercises(movement_pattern);
