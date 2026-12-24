import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';
import { initHeaderShadow, initRevealObserver } from '../utils/scrollEffects.js';

/** Punto de entrada del portal `demos/index.html`. */
hydrateStaticWhatsAppLinks();
initHeaderShadow();
initRevealObserver();
