CREATE TABLE portal_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 20000),
  photo bytea NOT NULL CHECK (octet_length(photo) BETWEEN 32 AND 750000),
  caption text NOT NULL DEFAULT '' CHECK (length(caption) <= 300),
  published_at timestamptz NOT NULL DEFAULT now(),
  revision integer NOT NULL DEFAULT 1
);
CREATE INDEX portal_articles_latest ON portal_articles (published_at DESC, id DESC);
