import { SITE_CONFIG } from '../config.js';

/**
 * Construye una URL de WhatsApp válida con mensaje precargado.
 *
 * Precondiciones:
 * - `message` es una cadena opcional (si se omite o está vacía, se utiliza el mensaje por defecto de SITE_CONFIG).
 * - `phone` contiene dígitos en formato internacional sin signos (por defecto SITE_CONFIG.contact.whatsappNumber).
 *
 * Postcondiciones:
 * - Devuelve una URL absoluta `https://wa.me/<digitos>?text=<mensaje_codificado>` lista para abrir en navegador o app.
 */
export function buildWhatsAppUrl(
  message = SITE_CONFIG.defaultWhatsappMessage,
  phone = SITE_CONFIG.contact.whatsappNumber
) {
  const sanitizedPhone = String(phone).replace(/\D/g, '');
  const cleanMessage = typeof message === 'string' && message.trim().length > 0
    ? message.trim()
    : SITE_CONFIG.defaultWhatsappMessage;

  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(cleanMessage)}`;
}

/**
 * Sincroniza todos los enlaces estáticos marcados con `[data-whatsapp-link]` en el DOM.
 *
 * Precondiciones:
 * - El documento está cargado y los elementos objetivo poseen el atributo `data-whatsapp-link`.
 *
 * Postcondiciones:
 * - Cada enlace recibe un `href` válido generado a partir de `data-whatsapp-message` (o el mensaje general)
 *   y atributos seguros de apertura externa (`target="_blank"`, `rel="noopener noreferrer"`).
 */
export function hydrateStaticWhatsAppLinks(root = document) {
  const links = root.querySelectorAll('[data-whatsapp-link]');

  links.forEach((link) => {
    const customMessage = link.getAttribute('data-whatsapp-message') || undefined;
    link.setAttribute('href', buildWhatsAppUrl(customMessage));
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener noreferrer');
  });
}
