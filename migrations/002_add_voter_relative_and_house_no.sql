-- Migration: Add canonical house_no, relative_name, and relation_type columns to voters table
-- Preserves existing data, idempotent, adds non-blocking indexes
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'voters' AND column_name = 'house_no') THEN
        ALTER TABLE voters ADD COLUMN house_no VARCHAR(100);
        CREATE INDEX IF NOT EXISTS idx_voters_house_no ON voters(house_no);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'voters' AND column_name = 'relative_name') THEN
        ALTER TABLE voters ADD COLUMN relative_name VARCHAR(255);
        CREATE INDEX IF NOT EXISTS idx_voters_relative_name ON voters(relative_name);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'voters' AND column_name = 'relation_type') THEN
        ALTER TABLE voters ADD COLUMN relation_type VARCHAR(50);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'voters' AND column_name = 'relationship_type') THEN
        ALTER TABLE voters ADD COLUMN relationship_type VARCHAR(50);
    END IF;
END $$;
