-- Migration 003: Election Symbols and Party-Symbol Mappings
-- Created for Voterise Batch 1 Implementation Correction

CREATE TABLE IF NOT EXISTS election_symbols (
  id SERIAL PRIMARY KEY,
  symbol_name VARCHAR(255) UNIQUE NOT NULL,
  symbol_icon_url TEXT,
  classification VARCHAR(50) DEFAULT 'Reserved',
  default_status VARCHAR(50) DEFAULT 'Active',
  eci_verification_status VARCHAR(50) DEFAULT 'Verified',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS party_symbol_mappings (
  id SERIAL PRIMARY KEY,
  party_id INTEGER REFERENCES political_parties(id) ON DELETE CASCADE,
  symbol_id INTEGER REFERENCES election_symbols(id) ON DELETE CASCADE,
  election_type VARCHAR(100) DEFAULT 'Lok Sabha',
  election_year INTEGER DEFAULT 2026,
  eci_verification_status VARCHAR(50) DEFAULT 'Verified',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unique_party_symbol_mapping UNIQUE (party_id, symbol_id)
);

-- Ensure archiving columns exist on political_parties if not already present
ALTER TABLE political_parties ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP;
ALTER TABLE political_parties ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active';
