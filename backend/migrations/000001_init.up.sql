CREATE TABLE IF NOT EXISTS compositions (
  id UUID PRIMARY KEY,
  -- user_sub = sub из JWT (Keycloak). Так мы привязываем данные к пользователю без отдельной таблицы users.
  user_sub TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  title TEXT NOT NULL DEFAULT '',
  -- image_path хранит имя файла в uploads volume (а наружу отдаём /uploads/<image_path>).
  image_path TEXT NOT NULL,
  -- elements — JSON со списком модулей/элементов с фронта (быстро для MVP).
  elements JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS compositions_user_sub_created_at_idx
  ON compositions (user_sub, created_at DESC);

