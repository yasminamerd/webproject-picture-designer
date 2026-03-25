package httpapi

import (
	"encoding/json"
	"net/http"
	"strings"

	"picture-designer/backend/internal/auth"
	"picture-designer/backend/internal/service"
)

// CompositionHTTPHandler — тонкий слой “HTTP -> сервис”.
// Он не знает про SQL и файлы: только валидирует входные данные, достаёт userSub из JWT
// и вызывает бизнес-логику в service.
type CompositionHTTPHandler struct {
	svc *service.CompositionService
}

func NewCompositionHTTPHandler(svc *service.CompositionService) *CompositionHTTPHandler {
	return &CompositionHTTPHandler{svc: svc}
}

func (h *CompositionHTTPHandler) List(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.FromContext(r.Context())
	if !ok {
		http.Error(w, "missing auth claims", http.StatusUnauthorized)
		return
	}

	// userSub берём из токена (sub) — это “встроенный” id пользователя у Keycloak.
	items, err := h.svc.List(r.Context(), claims.Subject, 50)
	if err != nil {
		http.Error(w, "failed to list compositions", http.StatusInternalServerError)
		return
	}

	writeJSON(w, http.StatusOK, items)
}

func (h *CompositionHTTPHandler) Get(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.FromContext(r.Context())
	if !ok {
		http.Error(w, "missing auth claims", http.StatusUnauthorized)
		return
	}

	id := strings.TrimPrefix(r.URL.Path, "/api/compositions/")
	id = strings.TrimSpace(id)
	if id == "" {
		http.Error(w, "missing id", http.StatusBadRequest)
		return
	}

	// Важно: доступ к композиции ограничен owner'ом (по userSub) внутри storage слоя.
	item, found, err := h.svc.Get(r.Context(), claims.Subject, id)
	if err != nil {
		http.Error(w, "failed to get composition", http.StatusInternalServerError)
		return
	}
	if !found {
		http.Error(w, "not found", http.StatusNotFound)
		return
	}

	writeJSON(w, http.StatusOK, item)
}

func (h *CompositionHTTPHandler) Create(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.FromContext(r.Context())
	if !ok {
		http.Error(w, "missing auth claims", http.StatusUnauthorized)
		return
	}

	var req service.CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid json", http.StatusBadRequest)
		return
	}

	// В этом эндпоинте принимаем dataURL (base64) — так проще связать с текущим фронтом.
	// Если нужно “правильнее”, можно заменить на multipart/form-data.
	created, err := h.svc.Create(r.Context(), claims.Subject, req)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	writeJSON(w, http.StatusCreated, created)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

