ALTER TABLE lead_notifications ADD COLUMN to_client INTEGER NOT NULL DEFAULT 0 CHECK (to_client IN (0, 1));
