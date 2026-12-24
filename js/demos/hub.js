import { initNavigation } from '../components/navigation.js';
import { initHeaderShadow } from '../utils/scrollEffects.js';
import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

/** Punto de entrada del portal `demos/index.html`. */
hydrateStaticWhatsAppLinks();
initNavigation();
initHeaderShadow();
