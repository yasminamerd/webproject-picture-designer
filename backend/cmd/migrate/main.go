package main

import (
	"log"
	"os"
	"path/filepath"

	"picture-designer/backend/internal/config"
	"picture-designer/backend/internal/migrate"
	"picture-designer/backend/internal/storage/db"
)

func main() {
	// Отдельная команда миграций — полезно, когда не хочется включать автомиграции при старте API.
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config: %v", err)
	}

	sqlDB, err := db.Open(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("db: %v", err)
	}
	defer sqlDB.Close()

	// Default to ./migrations relative to backend working directory.
	dir := os.Getenv("MIGRATIONS_DIR")
	if dir == "" {
		dir = filepath.Join(".", "migrations")
	}

	if err := migrate.Up(sqlDB, dir); err != nil {
		log.Fatalf("migrate: %v", err)
	}
	log.Printf("migrations applied from %s", dir)
}

