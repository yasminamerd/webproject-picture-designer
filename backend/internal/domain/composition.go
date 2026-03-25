// Package domain содержит сущности бизнес-логики без зависимостей от HTTP/SQL (слой модели для ТЗ).
package domain

import (
	"encoding/json"
	"time"
)

// ModuleImage — ссылка на сохранённый файл фрагмента композиции по модулю.
type ModuleImage struct {
	ModuleID int64  `json:"moduleId"`
	ImageURL string `json:"imageUrl"`
}

// Composition — сохранённая пользователем композиция: превью на диске + JSON элементов редактора.
type Composition struct {
	ID        string          `json:"id"`
	UserSub   string          `json:"-"` // sub из JWT; наружу не отдаём
	CreatedAt time.Time       `json:"createdAt"`
	Title     string          `json:"title"`
	ImageURL  string          `json:"imageUrl"` // общее превью: /uploads/...
	Elements  json.RawMessage `json:"elements"`
	// ModuleImages — отдельные картинки по границам модулей (если сохранялись с модулями).
	ModuleImages []ModuleImage `json:"moduleImages,omitempty"`
}
