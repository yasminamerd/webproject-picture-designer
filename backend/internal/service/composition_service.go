package service

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	"picture-designer/backend/internal/domain"
	"picture-designer/backend/internal/storage"
)

type CompositionService struct {
	repo       storage.CompositionRepository
	uploadsDir string
}

func NewCompositionService(repo storage.CompositionRepository, uploadsDir string) *CompositionService {
	return &CompositionService{repo: repo, uploadsDir: uploadsDir}
}

// ModuleImageInput — один модуль: id и data URL картинки в границах модуля.
type ModuleImageInput struct {
	ModuleID  int64  `json:"moduleId"`
	ImageData string `json:"imageData"`
}

type CreateRequest struct {
	Title     string `json:"title"`
	// ImageData — общее превью всего полотна (как раньше).
	ImageData string `json:"imageData"`
	Elements  json.RawMessage `json:"elements"`
	// ModuleImages — опционально: отдельный снимок по каждому модулю.
	ModuleImages []ModuleImageInput `json:"moduleImages"`
}

// storedModuleImage — то, что кладём в JSONB module_images в БД.
type storedModuleImage struct {
	ModuleID  int64  `json:"moduleId"`
	ImagePath string `json:"image_path"`
}

func (s *CompositionService) List(ctx context.Context, userSub string, limit int) ([]domain.Composition, error) {
	return s.repo.ListByUser(ctx, userSub, limit)
}

func (s *CompositionService) Get(ctx context.Context, userSub, id string) (domain.Composition, bool, error) {
	return s.repo.GetByID(ctx, userSub, id)
}

func (s *CompositionService) Create(ctx context.Context, userSub string, req CreateRequest) (domain.Composition, error) {
	if userSub == "" {
		return domain.Composition{}, fmt.Errorf("userSub is required")
	}
	if req.ImageData == "" {
		return domain.Composition{}, fmt.Errorf("imageData is required")
	}

	if len(req.Elements) == 0 {
		req.Elements = json.RawMessage("[]")
	}

	if err := os.MkdirAll(s.uploadsDir, 0o755); err != nil {
		return domain.Composition{}, err
	}

	id, err := newUUIDv4()
	if err != nil {
		return domain.Composition{}, err
	}

	imgBytes, ext, err := decodeDataURLImage(req.ImageData)
	if err != nil {
		return domain.Composition{}, err
	}

	filename := fmt.Sprintf("%s-%d.%s", strings.ReplaceAll(id, "-", ""), time.Now().Unix(), ext)
	fullPath := filepath.Join(s.uploadsDir, filename)
	if err := os.WriteFile(fullPath, imgBytes, 0o644); err != nil {
		return domain.Composition{}, err
	}

	var storedMods []storedModuleImage
	for i, mi := range req.ModuleImages {
		if mi.ImageData == "" {
			continue
		}
		b, extMod, err := decodeDataURLImage(mi.ImageData)
		if err != nil {
			return domain.Composition{}, fmt.Errorf("module %d: %w", i, err)
		}
		modName := fmt.Sprintf("%s-m%d-%d.%s", strings.ReplaceAll(id, "-", ""), mi.ModuleID, time.Now().UnixNano(), extMod)
		modPath := filepath.Join(s.uploadsDir, modName)
		if err := os.WriteFile(modPath, b, 0o644); err != nil {
			return domain.Composition{}, err
		}
		storedMods = append(storedMods, storedModuleImage{ModuleID: mi.ModuleID, ImagePath: modName})
	}

	modJSON, err := json.Marshal(storedMods)
	if err != nil {
		return domain.Composition{}, err
	}

	c := domain.Composition{
		ID:        id,
		UserSub:   userSub,
		CreatedAt: time.Now(),
		Title:     req.Title,
		ImageURL:  "/uploads/" + filename,
		Elements:  req.Elements,
	}
	for _, sm := range storedMods {
		c.ModuleImages = append(c.ModuleImages, domain.ModuleImage{
			ModuleID: sm.ModuleID,
			ImageURL: "/uploads/" + sm.ImagePath,
		})
	}

	if err := s.repo.Create(ctx, c, filename, modJSON); err != nil {
		return domain.Composition{}, err
	}
	return c, nil
}

func newUUIDv4() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80

	hexed := hex.EncodeToString(b)
	return fmt.Sprintf("%s-%s-%s-%s-%s", hexed[0:8], hexed[8:12], hexed[12:16], hexed[16:20], hexed[20:32]), nil
}
