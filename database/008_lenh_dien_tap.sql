-- Ràng buộc một tổ chỉ xuất hiện một lần trong mỗi lệnh.
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_recipient_area
  ON order_recipients(order_id, area_id);
INSERT INTO order_templates (id, name, content, version)
VALUES ('00000000-0000-4000-8000-000000000701', 'Rà soát địa bàn diễn tập',
  'Tổ trưởng xác nhận đã nhận thông tin và báo cáo kết quả rà soát theo phân công.', 1)
ON CONFLICT (id) DO NOTHING;
COMMIT;
