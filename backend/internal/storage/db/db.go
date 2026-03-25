package db

import (
	"context"
	"database/sql"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"
)

func Open(databaseURL string) (*sql.DB, error) {
	// Используем database/sql + pgx stdlib драйвер — это простой и привычный стек для учебного проекта.
	db, err := sql.Open("pgx", databaseURL)
	if err != nil {
		return nil, err
	}

	// Небольшой пул соединений: достаточно для API, но не создаёт лишнюю нагрузку на Postgres.
	db.SetMaxOpenConns(10)
	db.SetMaxIdleConns(5)
	db.SetConnMaxLifetime(30 * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		// Если не можем достучаться до БД на старте — лучше упасть сразу и явно.
		_ = db.Close()
		return nil, err
	}

	return db, nil
}

