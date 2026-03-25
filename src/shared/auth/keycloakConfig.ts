// Параметры публичного клиента OIDC (ТЗ: IAM в Docker). Должны совпадать с realm в Keycloak
// и с KEYCLOAK_CLIENT_ID / audience на бекенде — иначе токен не пройдёт проверку.
// URL — адрес Keycloak с хоста браузера (порт см. KEYCLOAK_PORT в docker-compose).
export const keycloakConfig = {
  url: 'http://localhost:8081',
  realm: 'picture-designer',
  clientId: 'picture-designer-frontend',
};
