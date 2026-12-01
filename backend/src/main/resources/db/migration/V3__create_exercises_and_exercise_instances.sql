-- V3__create_exercises_and_exercise_instances.sql

CREATE TABLE exercises (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE exercise_instances (
    id SERIAL PRIMARY KEY,
    day_id INT NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    exercise_id INT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    order_number INT NOT NULL,
    target_sets INT,
    target_reps INT,
    target_load NUMERIC(6,2), -- kg or lbs
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_exercise_instances_day_id ON exercise_instances(day_id);
CREATE INDEX idx_exercise_instances_exercise_id ON exercise_instances(exercise_id);
