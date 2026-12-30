-- Portfolio showcase: additive, private by default, references existing storage.
CREATE TABLE portfolio_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK(kind IN ('skill','experience','certificate')),
  title text NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  subtitle text NOT NULL DEFAULT '' CHECK(length(subtitle)<=120),
  description text NOT NULL DEFAULT '' CHECK(length(description)<=2000),
  period text NOT NULL DEFAULT '' CHECK(length(period)<=100),
  url text NOT NULL DEFAULT '' CHECK(length(url)<=1024),
  image uuid REFERENCES media(id) ON DELETE SET NULL,
  attachment uuid REFERENCES assets(id) ON DELETE SET NULL,
  published boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0 CHECK(position BETWEEN 0 AND 9999),
  updated timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX portfolio_public ON portfolio_items(kind,published,position,title);

CREATE TABLE project_details (
  entry_id uuid PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT '' CHECK(length(role)<=120),
  status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','completed','prototype','archived')),
  challenge text NOT NULL DEFAULT '' CHECK(length(challenge)<=2000),
  solution text NOT NULL DEFAULT '' CHECK(length(solution)<=4000),
  outcome text NOT NULL DEFAULT '' CHECK(length(outcome)<=2000),
  repo text NOT NULL DEFAULT '' CHECK(length(repo)<=1024),
  demo text NOT NULL DEFAULT '' CHECK(length(demo)<=1024),
  featured boolean NOT NULL DEFAULT false,
  updated timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE project_gallery (
  entry_id uuid NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK(position BETWEEN 0 AND 11),
  PRIMARY KEY(entry_id,media_id), UNIQUE(entry_id,position)
);
CREATE INDEX project_gallery_media ON project_gallery(media_id);

CREATE TABLE project_attachments (
  entry_id uuid NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  position integer NOT NULL CHECK(position BETWEEN 0 AND 11),
  PRIMARY KEY(entry_id,asset_id), UNIQUE(entry_id,position)
);
ALTER TABLE assets ADD COLUMN title text NOT NULL DEFAULT '' CHECK(length(title)<=160),
  ADD COLUMN description text NOT NULL DEFAULT '' CHECK(length(description)<=1000),
  ADD COLUMN category text NOT NULL DEFAULT '' CHECK(length(category)<=80);
