-- Отдельные файлы превью по каждому модулю (пути + module_id в JSON).
ALTER TABLE compositions
  ADD COLUMN IF NOT EXISTS module_images JSONB NOT NULL DEFAULT '[]'::jsonb;
