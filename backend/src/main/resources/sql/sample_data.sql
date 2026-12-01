-- Sample data for development/testing
-- This file is for reference and can be used for seeding data

INSERT INTO users (username, email, password_hash, first_name, last_name) VALUES
('john_doe', 'john.doe@example.com', '$2a$10$example_hash', 'John', 'Doe'),
('jane_smith', 'jane.smith@example.com', '$2a$10$example_hash', 'Jane', 'Smith'),
('mike_wilson', 'mike.wilson@example.com', '$2a$10$example_hash', 'Mike', 'Wilson');

INSERT INTO trainers (user_id, specialization, experience_years, hourly_rate, bio, is_available) VALUES
(1, 'Personal Training', 5, 75.00, 'Certified personal trainer with 5 years of experience', true),
(2, 'Yoga Instructor', 3, 60.00, 'Yoga instructor specializing in Vinyasa and Hatha', true),
(3, 'CrossFit Coach', 7, 85.00, 'CrossFit Level 2 trainer with competition experience', false);
