-- V4__create_workout_sessions_and_entries.sql

CREATE TABLE workout_sessions (
    id SERIAL PRIMARY KEY,
    client_id INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    program_id INT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    day_id INT NOT NULL REFERENCES days(id) ON DELETE CASCADE,
    session_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workout_entries (
    id SERIAL PRIMARY KEY,
    session_id INT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id INT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    sets INT,
    reps INT,
    load NUMERIC(6,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_workout_sessions_client_id ON workout_sessions(client_id);
CREATE INDEX idx_workout_sessions_program_id ON workout_sessions(program_id);
CREATE INDEX idx_workout_sessions_day_id ON workout_sessions(day_id);
CREATE INDEX idx_workout_entries_session_id ON workout_entries(session_id);
CREATE INDEX idx_workout_entries_exercise_id ON workout_entries(exercise_id);
