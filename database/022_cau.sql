CREATE TABLE bridges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  route text NOT NULL,
  latitude double precision NOT NULL CHECK(latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK(longitude BETWEEN -180 AND 180),
  note text NOT NULL,
  life_jackets integer CHECK(life_jackets >= 0)
);
COMMENT ON COLUMN bridges.life_jackets IS 'NULL khi chưa kiểm kê, 0 khi xác nhận không có';
