# TALVEN — Sitio Web de Presentación

Sitio institucional estático, modular y sin dependencias de compilación para **TALVEN — Asesoría y Arquitectura IT**.

## Estructura escalable

```text
talven-web/
├── index.html                   # Documento semántico, SEO y estructura de secciones
├── robots.txt                   # Directivas de indexación
├── sitemap.xml                  # Mapa del sitio para buscadores
├── assets/
│   ├── icons/
│   │   ├── favicon.svg          # Favicon basado en el arco Torii minimalista
│   │   └── logo-torii.svg       # Logotipo vectorial independiente
│   └── images/                  # Fotografías editoriales optimizadas
├── css/
│   ├── tokens.css               # Paleta, tipografía, espaciado y radios
│   ├── base.css                 # Reset, tipografía base y accesibilidad
│   ├── layout.css               # Contenedores, encabezado, menú móvil y pie
│   ├── components.css           # Botones, etiquetas y acceso directo de WhatsApp
│   └── sections.css             # Estilos específicos de cada sección
└── js/
    ├── config.js                # Datos de contacto y WhatsApp (única fuente de verdad)
    ├── main.js                  # Inicialización de la aplicación
    ├── data/
    │   ├── services.js          # Pilares 01 Gestión, 02 Digital y 03 Automatización
    │   ├── scope.js             # Evaluador de alcance, matriz Qué hacemos / Qué no y FAQ
    │   └── process.js           # Metodología en 4 etapas
    ├── utils/
    │   └── whatsapp.js          # Generación de enlaces de WhatsApp con contexto
    └── components/
        ├── navigation.js        # Menú móvil y seguimiento de sección activa
        ├── servicesShowcase.js  # Renderizado y filtrado de pilares
        ├── scopeDiagnostic.js   # Evaluador interactivo de alcance
        └── faqAccordion.js      # Acordeón accesible de preguntas frecuentes
```

## Cómo actualizar información rápidamente

- **Número de WhatsApp, correo o LinkedIn**: editar `js/config.js` (y actualizar el enlace de respaldo en `index.html`).
- **Agregar un cuarto pilar de servicio**: sumar un objeto en `js/data/services.js`; la interfaz se renderiza automáticamente.
- **Modificar preguntas del evaluador o FAQ**: editar `js/data/scope.js`.

## Vista previa local

Ejecutar desde esta carpeta:

```bash
python3 -m http.server 8080
```

Luego abrir `http://localhost:8080` en el navegador.
