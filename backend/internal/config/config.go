package config

import (
	"fmt"
	"os"
	"strconv"
)

// Config — минимальный конфиг приложения.
// Мы читаем env напрямую, чтобы не усложнять инфраструктуру: docker-compose легко подставляет переменные.
type Config struct {
	Env            string
	HTTPAddr       string
	DatabaseURL    string
	KeycloakIssuer string
	KeycloakAud    string
	UploadsDir     string
}

func Load() (Config, error) {
	// Значения по умолчанию подобраны для локального dev запуска.
	env := getEnv("APP_ENV", "dev")
	port := getEnv("API_PORT", "8080")
	httpAddr := getEnv("API_ADDR", ":"+port)

	uploadsDir := getEnv("UPLOADS_DIR", "./uploads")

	cfg := Config{
		Env:            env,
		HTTPAddr:       httpAddr,
		DatabaseURL:    os.Getenv("DATABASE_URL"),
		// Issuer realm и client_id должны соответствовать Keycloak и полям токена (iss, aud).
		KeycloakIssuer: os.Getenv("KEYCLOAK_ISSUER_URL"),
		KeycloakAud:    os.Getenv("KEYCLOAK_CLIENT_ID"),
		UploadsDir:     uploadsDir,
	}

	if cfg.KeycloakIssuer == "" {
		return Config{}, fmt.Errorf("KEYCLOAK_ISSUER_URL is required")
	}
	if cfg.KeycloakAud == "" {
		return Config{}, fmt.Errorf("KEYCLOAK_CLIENT_ID is required")
	}
	if cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}

	if v := os.Getenv("API_PORT"); v != "" {
		if _, err := strconv.Atoi(v); err != nil {
			return Config{}, fmt.Errorf("API_PORT must be numeric: %w", err)
		}
	}

	return cfg, nil
}

func getEnv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
