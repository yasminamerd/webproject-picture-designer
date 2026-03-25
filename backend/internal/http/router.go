package httpapi

import (
	"net/http"
)

// Router — минимальный HTTP-роутер на стандартной библиотеке.
// Здесь нет “магии” фреймворков: маршруты и middleware собираются вручную,
// чтобы было видно IoC/DI и чтобы проект было проще защищать на зачёте.
type Dependencies struct {
	AuthMiddleware func(next http.Handler) http.Handler
	Composition    CompositionHandler
	Uploads        http.Handler
}

type CompositionHandler interface {
	List(w http.ResponseWriter, r *http.Request)
	Create(w http.ResponseWriter, r *http.Request)
	Get(w http.ResponseWriter, r *http.Request)
}

type Router struct {
	mux *http.ServeMux
}

func NewRouter(deps Dependencies) *Router {
	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
		// Health нужен для простого smoke-теста и для docker healthcheck'ов (при желании).
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"ok"}`))
	})

	// Protected API.
	protected := http.NewServeMux()
	protected.HandleFunc("/api/compositions", func(w http.ResponseWriter, r *http.Request) {
		// Здесь сознательно оставлен ручной switch по методам:
		// так проще читать и не тянуть дополнительные роутеры.
		switch r.Method {
		case http.MethodGet:
			deps.Composition.List(w, r)
		case http.MethodPost:
			deps.Composition.Create(w, r)
		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})
	protected.HandleFunc("/api/compositions/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		deps.Composition.Get(w, r)
	})

	var protectedHandler http.Handler = protected
	if deps.AuthMiddleware != nil {
		// Auth накладываем только на защищённый mux, а /api/health оставляем публичным.
		protectedHandler = deps.AuthMiddleware(protectedHandler)
	}

	// Route protected mux via a prefix match.
	mux.Handle("/api/compositions", protectedHandler)
	mux.Handle("/api/compositions/", protectedHandler)

	if deps.Uploads != nil {
		// /uploads/* — раздача сохранённых изображений композиций.
		mux.Handle("/uploads/", deps.Uploads)
	}

	return &Router{mux: mux}
}

func (r *Router) Handler() http.Handler {
	return r.mux
}

