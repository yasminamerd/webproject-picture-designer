declare module 'dom-to-image';

// Keycloak adapter (script /js/keycloak.js) кладёт фабрику в window.Keycloak.
// Мы используем его, потому что npm установка keycloak-js может быть недоступна (сеть/прокси).
/** keycloak-js: конструктор экземпляра (см. `new Keycloak` в приложении). */
declare const Keycloak: new (config: {
  url: string;
  realm: string;
  clientId: string;
}) => import('keycloak-js').default;
