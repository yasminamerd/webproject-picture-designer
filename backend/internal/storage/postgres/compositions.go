package postgres

import (
	"context"
	"database/sql"
	"encoding/json"

	"picture-designer/backend/internal/domain"
)

// CompositionRepo — Postgres-реализация репозитория композиций.
// Важно: все выборки фильтруются по userSub, чтобы пользователь видел только свои данные.
type CompositionRepo struct {
	db *sql.DB
}

func NewCompositionRepo(db *sql.DB) *CompositionRepo {
	return &CompositionRepo{db: db}
}

// Запись в БД: [{ "moduleId": 1, "image_path": "..." }, ...]
type moduleImageStored struct {
	ModuleID  int64  `json:"moduleId"`
	ImagePath string `json:"image_path"`
}

func parseModuleImagesJSON(raw []byte) ([]domain.ModuleImage, error) {
	if len(raw) == 0 || string(raw) == "null" {
		return nil, nil
	}
	var rows []moduleImageStored
	if err := json.Unmarshal(raw, &rows); err != nil {
		return nil, err
	}
	out := make([]domain.ModuleImage, 0, len(rows))
	for _, r := range rows {
		out = append(out, domain.ModuleImage{
			ModuleID: r.ModuleID,
			ImageURL: "/uploads/" + r.ImagePath,
		})
	}
	return out, nil
}

func (r *CompositionRepo) ListByUser(ctx context.Context, userSub string, limit int) ([]domain.Composition, error) {
	if limit <= 0 {
		limit = 50
	}

	rows, err := r.db.QueryContext(ctx, `
		SELECT id::text, created_at, title, image_path, elements, COALESCE(module_images, '[]'::jsonb)
		FROM compositions
		WHERE user_sub = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, userSub, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []domain.Composition
	for rows.Next() {
		var c domain.Composition
		var imagePath string
		var elements []byte
		var modRaw []byte
		if err := rows.Scan(&c.ID, &c.CreatedAt, &c.Title, &imagePath, &elements, &modRaw); err != nil {
			return nil, err
		}
		c.ImageURL = "/uploads/" + imagePath
		if len(elements) == 0 {
			c.Elements = json.RawMessage("[]")
		} else {
			c.Elements = json.RawMessage(elements)
		}
		mods, err := parseModuleImagesJSON(modRaw)
		if err != nil {
			return nil, err
		}
		c.ModuleImages = mods
		out = append(out, c)
	}
	return out, rows.Err()
}

func (r *CompositionRepo) GetByID(ctx context.Context, userSub, id string) (domain.Composition, bool, error) {
	var c domain.Composition
	var imagePath string
	var elements []byte
	var modRaw []byte
	err := r.db.QueryRowContext(ctx, `
		SELECT id::text, created_at, title, image_path, elements, COALESCE(module_images, '[]'::jsonb)
		FROM compositions
		WHERE user_sub = $1 AND id = $2::uuid
	`, userSub, id).Scan(&c.ID, &c.CreatedAt, &c.Title, &imagePath, &elements, &modRaw)
	if err == sql.ErrNoRows {
		return domain.Composition{}, false, nil
	}
	if err != nil {
		return domain.Composition{}, false, err
	}
	c.ImageURL = "/uploads/" + imagePath
	c.Elements = json.RawMessage(elements)
	mods, err := parseModuleImagesJSON(modRaw)
	if err != nil {
		return domain.Composition{}, false, err
	}
	c.ModuleImages = mods
	return c, true, nil
}

func (r *CompositionRepo) Create(ctx context.Context, c domain.Composition, imagePath string, moduleImagesJSON json.RawMessage) error {
	if len(moduleImagesJSON) == 0 {
		moduleImagesJSON = json.RawMessage("[]")
	}
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO compositions (id, user_sub, title, image_path, elements, module_images)
		VALUES ($1::uuid, $2, $3, $4, $5::jsonb, $6::jsonb)
	`, c.ID, c.UserSub, c.Title, imagePath, []byte(c.Elements), []byte(moduleImagesJSON))
	return err
}
