import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

/**
 * Inicializa los enlaces dinámicos de WhatsApp del portal de entornos de prueba.
 *
 * Precondiciones:
 * - El documento `demos/index.html` contiene enlaces con `[data-whatsapp-link]`.
 *
 * Postcondiciones:
 * - Todos los accesos a WhatsApp quedan sincronizados con `SITE_CONFIG`.
 */
function initDemoHub() {
  hydrateStaticWhatsAppLinks();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDemoHub);
} else {
  initDemoHub();
}
