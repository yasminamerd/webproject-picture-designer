// Один экземпляр Keycloak и один вызов init — иначе в React 18 Strict Mode (dev)
// эффект монтирования выполняется дважды и silent SSO даёт лишние редиректы / «мигание» страницы.
import Keycloak from 'keycloak-js';
import { keycloakConfig } from './keycloakConfig';

export const keycloak = new Keycloak({
  url: keycloakConfig.url,
  realm: keycloakConfig.realm,
  clientId: keycloakConfig.clientId,
});

let initPromise: Promise<boolean> | null = null;

export function initKeycloakOnce(): Promise<boolean> {
  if (!initPromise) {
    initPromise = keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      // iframe для check-sso — без полноэкранного редиректа при каждой загрузке (меньше «мигания»).
      checkLoginIframe: true,
      silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
    });
  }
  return initPromise;
}
