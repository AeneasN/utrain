ALTER TABLE clients ADD COLUMN active_program_id INTEGER;

ALTER TABLE clients
  ADD CONSTRAINT fk_clients_active_program
  FOREIGN KEY (active_program_id) REFERENCES programs(id) ON DELETE SET NULL;
