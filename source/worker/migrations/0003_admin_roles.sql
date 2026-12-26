ALTER TABLE admins ADD COLUMN role TEXT NOT NULL DEFAULT 'board';
ALTER TABLE admins ADD COLUMN committee TEXT;
UPDATE admins SET role='board' WHERE role IS NULL OR role='';
