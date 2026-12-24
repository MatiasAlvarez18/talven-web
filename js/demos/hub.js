import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';
import { initRevealObserver, initScrollChrome } from '../utils/scrollEffects.js';

/** Punto de entrada del portal `demos/index.html`. */
hydrateStaticWhatsAppLinks();
initScrollChrome();
initRevealObserver();
