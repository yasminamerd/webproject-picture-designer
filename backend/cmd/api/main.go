package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"

	"picture-designer/backend/internal/migrate"
	"picture-designer/backend/internal/config"
	"picture-designer/backend/internal/auth"
	"picture-designer/backend/internal/http"
	"picture-designer/backend/internal/http/middleware"
	"picture-designer/backend/internal/service"
	"picture-designer/backend/internal/storage/db"
	"picture-designer/backend/internal/storage/postgres"
)

func main() {
	// Конфиг берём только из env: так проще упаковывать в docker и
	// одинаково запускать локально/в контейнере.
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config: %v", err)
	}

	// Подключение к БД создаём один раз и прокидываем дальше по слоям (DI вручную).
	sqlDB, err := db.Open(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("db: %v", err)
	}
	defer sqlDB.Close()

	if os.Getenv("RUN_MIGRATIONS") == "1" {
		// Автомиграции удобны для учебного стенда/демо.
		// В проде обычно миграции гоняют отдельной командой/джобой.
		dir := os.Getenv("MIGRATIONS_DIR")
		if dir == "" {
			dir = filepath.Join(".", "migrations")
		}
		if err := migrate.Up(sqlDB, dir); err != nil {
			log.Fatalf("migrate: %v", err)
		}
	}

	// OIDC verifier достаёт метаданные и JWKS у Keycloak и валидирует подпись/issuer/audience.
	verifier, err := auth.NewVerifier(context.Background(), cfg.KeycloakIssuer, cfg.KeycloakAud)
	if err != nil {
		log.Fatalf("auth: %v", err)
	}

	// DI без контейнеров: repo -> service -> http handler -> router.
	compRepo := postgres.NewCompositionRepo(sqlDB)
	compSvc := service.NewCompositionService(compRepo, cfg.UploadsDir)
	compHandler := httpapi.NewCompositionHTTPHandler(compSvc)

	// Файлы композиций сохраняем на диск (volume) и отдаём как статику по /uploads/*.
	uploads := http.StripPrefix("/uploads/", http.FileServer(http.Dir(filepath.Clean(cfg.UploadsDir))))

	router := httpapi.NewRouter(httpapi.Dependencies{
		AuthMiddleware: verifier.Middleware,
		Composition:    compHandler,
		Uploads:        uploads,
	})

	handler := middleware.Chain(
		router.Handler(),
		middleware.CORS(os.Getenv("CORS_ALLOW_ORIGIN")),
	)

	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           handler,
		ReadHeaderTimeout: 5 * time.Second,
	}

	log.Printf("api listening on http://localhost%s", cfg.HTTPAddr)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("listen: %v", err)
	}
}

