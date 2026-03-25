FROM golang:1.23-alpine AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /out/api ./cmd/api

FROM alpine:3.20
WORKDIR /app
COPY --from=build /out/api /app/api
COPY --from=build /src/migrations /app/migrations

# Миграции кладём внутрь образа, чтобы контейнер мог сам поднять схему БД в учебном стенде.
# Для прод-архитектуры обычно миграции выносят в отдельную команду/джобу.
EXPOSE 8080
ENTRYPOINT ["/app/api"]

