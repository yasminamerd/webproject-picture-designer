package auth

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/coreos/go-oidc/v3/oidc"
)

type Claims struct {
	// Subject — это user id из токена (в Keycloak обычно "sub").
	// Мы используем его как "user_sub" для фильтрации данных в БД.
	Subject string
}

type ctxKey string

const claimsKey ctxKey = "claims"

func FromContext(ctx context.Context) (Claims, bool) {
	v := ctx.Value(claimsKey)
	c, ok := v.(Claims)
	return c, ok
}

type Verifier struct {
	verifier *oidc.IDTokenVerifier
	clientID string
}

func NewVerifier(ctx context.Context, issuerURL, audience string) (*Verifier, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	// issuerURL — URL для .well-known и JWKS (в Docker: http://keycloak:8080/realms/...).
	// Поле iss в JWT с браузера часто http://localhost:8081/... — поэтому SkipIssuerCheck.
	provider, err := oidc.NewProvider(ctx, issuerURL)
	if err != nil {
		return nil, fmt.Errorf("oidc provider: %w", err)
	}

	verifier := provider.Verifier(&oidc.Config{
		ClientID: audience,
		// Подпись и exp проверяем по JWKS от issuerURL; iss в токене может отличаться (localhost vs keycloak).
		SkipIssuerCheck: true,
		// Access token Keycloak: aud часто "account", client id лежит в azp — проверяем сами ниже.
		SkipClientIDCheck: true,
	})

	return &Verifier{verifier: verifier, clientID: audience}, nil
}

// audienceOK — для access token Keycloak: приоритет azp, иначе aud (строка или массив).
func audienceOK(claims map[string]interface{}, clientID string) bool {
	if azp, ok := claims["azp"].(string); ok && azp == clientID {
		return true
	}
	switch aud := claims["aud"].(type) {
	case string:
		return aud == clientID
	case []interface{}:
		for _, a := range aud {
			if s, ok := a.(string); ok && s == clientID {
				return true
			}
		}
	}
	return false
}

func (v *Verifier) Middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Стандарт OIDC: заголовок Authorization: Bearer <access_token>.
		raw := r.Header.Get("Authorization")
		if raw == "" {
			http.Error(w, "missing Authorization header", http.StatusUnauthorized)
			return
		}

		const prefix = "Bearer "
		if !strings.HasPrefix(raw, prefix) {
			http.Error(w, "invalid Authorization header", http.StatusUnauthorized)
			return
		}

		token := strings.TrimSpace(strings.TrimPrefix(raw, prefix))
		if token == "" {
			http.Error(w, "empty bearer token", http.StatusUnauthorized)
			return
		}

		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		defer cancel()

		idToken, err := v.verifier.Verify(ctx, token)
		if err != nil {
			http.Error(w, "token verification failed", http.StatusUnauthorized)
			return
		}

		var rawClaims map[string]interface{}
		if err := idToken.Claims(&rawClaims); err != nil {
			http.Error(w, "token verification failed", http.StatusUnauthorized)
			return
		}
		if !audienceOK(rawClaims, v.clientID) {
			http.Error(w, "invalid audience", http.StatusUnauthorized)
			return
		}

		claims := Claims{Subject: idToken.Subject}
		r = r.WithContext(context.WithValue(r.Context(), claimsKey, claims))
		next.ServeHTTP(w, r)
	})
}
