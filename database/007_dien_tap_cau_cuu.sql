-- Dữ liệu diễn tập để phát triển luồng cầu cứu.
BEGIN;
INSERT INTO incidents (id, name, mode, status, starts_at)
VALUES ('00000000-0000-4000-8000-000000000601', 'Diễn tập cầu cứu minh họa', 'dien_tap', 'dang_dien_ra', now())
ON CONFLICT (id) DO NOTHING;
INSERT INTO teams (id, name, availability) VALUES
 ('00000000-0000-4000-8000-000000000611', 'Đội hỗ trợ minh họa 01', 'san_sang'),
 ('00000000-0000-4000-8000-000000000612', 'Đội hỗ trợ minh họa 02', 'san_sang')
ON CONFLICT (id) DO NOTHING;
COMMIT;
