ALTER TABLE events ADD COLUMN end_date TEXT;
UPDATE events SET end_date=date WHERE end_date IS NULL OR end_date='';
