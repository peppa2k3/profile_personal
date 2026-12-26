CREATE TABLE media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (length(label) BETWEEN 1 AND 120),
  bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 5242880),
  created timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profile ADD COLUMN avatar uuid REFERENCES media(id) ON DELETE SET NULL;
ALTER TABLE entries ADD COLUMN cover uuid REFERENCES media(id) ON DELETE SET NULL;
CREATE INDEX published_covers ON entries(cover) WHERE published;
ALTER TABLE assets ADD COLUMN activated timestamptz;
UPDATE assets SET activated=created WHERE cv;
ALTER TABLE messages ADD COLUMN delivery text NOT NULL DEFAULT 'off'
  CHECK (delivery IN ('off','sent','failed','pending'));
CREATE TABLE legacy_imports (
  source text PRIMARY KEY, target uuid, imported timestamptz NOT NULL DEFAULT now()
);
