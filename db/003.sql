ALTER TABLE entries
  ADD COLUMN markdown boolean NOT NULL DEFAULT false,
  ADD COLUMN tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN publish_at timestamptz,
  ADD COLUMN revision integer NOT NULL DEFAULT 1,
  ADD COLUMN github jsonb,
  ADD CONSTRAINT distinct_publish_modes CHECK (NOT published OR publish_at IS NULL);
CREATE UNIQUE INDEX github_repository ON entries ((github->>'id')) WHERE github IS NOT NULL;

-- Use the database clock on every public surface, including the image handler.
CREATE FUNCTION entry_visible(is_live boolean, scheduled timestamptz)
RETURNS boolean LANGUAGE sql STABLE AS $$
 SELECT is_live OR (scheduled IS NOT NULL AND scheduled <= now())
$$;

CREATE TABLE entry_history (
  entry_id uuid NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  revision integer NOT NULL,
  snapshot jsonb NOT NULL,
  saved timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, revision)
);
CREATE TABLE working_copies (
  slot text PRIMARY KEY,
  payload jsonb NOT NULL,
  saved timestamptz NOT NULL DEFAULT now()
);
CREATE FUNCTION record_entry_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND (to_jsonb(OLD)-'github') IS DISTINCT FROM (to_jsonb(NEW)-'github') THEN
    INSERT INTO entry_history(entry_id,revision,snapshot) VALUES(OLD.id,OLD.revision,to_jsonb(OLD)-'github');
    DELETE FROM entry_history WHERE entry_id=OLD.id AND revision<=OLD.revision-20;
    NEW.revision=OLD.revision+1;
  END IF;
  IF TG_OP='DELETE' THEN
    DELETE FROM working_copies WHERE slot=OLD.id::text;
    RETURN OLD;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER before_entry_change BEFORE UPDATE OR DELETE ON entries
FOR EACH ROW EXECUTE FUNCTION record_entry_history();
