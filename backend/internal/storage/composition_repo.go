package storage

import (
	"context"
	"encoding/json"

	"picture-designer/backend/internal/domain"
)

type CompositionRepository interface {
	ListByUser(ctx context.Context, userSub string, limit int) ([]domain.Composition, error)
	GetByID(ctx context.Context, userSub, id string) (domain.Composition, bool, error)
	Create(ctx context.Context, c domain.Composition, imagePath string, moduleImagesJSON json.RawMessage) error
}

