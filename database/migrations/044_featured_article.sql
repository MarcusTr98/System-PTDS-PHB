ALTER TABLE portal_articles ADD COLUMN featured boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX portal_articles_one_featured ON portal_articles (featured) WHERE featured;
