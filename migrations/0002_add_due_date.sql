ALTER TABLE tasks
ADD COLUMN dueDate TEXT DEFAULT NULL;

CREATE INDEX idx_tasks_due_date ON tasks(dueDate);