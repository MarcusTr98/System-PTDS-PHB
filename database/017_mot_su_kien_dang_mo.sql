-- Mỗi thời điểm chỉ có một sự kiện thực đang diễn ra.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS incidents_one_active_real
  ON incidents ((1)) WHERE mode='thuc' AND status='dang_dien_ra';
COMMIT;
