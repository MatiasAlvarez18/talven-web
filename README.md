# TALVEN — Sitio Web de Presentación y Entornos Interactivos

Sitio institucional estático, modular y sin dependencias de compilación para **TALVEN — Asesoría y Arquitectura IT**, acompañado de un portal de entornos interactivos de prueba para los tres pilares de servicio.

## Estructura escalable

```text
talven-web/
├── index.html                   # Landing principal, evaluador de alcance y acceso a pruebas
├── robots.txt                   # Directivas de indexación
├── sitemap.xml                  # Mapa del sitio para buscadores
├── demos/
│   ├── index.html               # Portal central de entornos interactivos
│   ├── gestion-web.html         # Sistema de Gestión Web (ERP multi-módulo con ABM)
│   ├── gestion-app.html         # Aplicación de Gestión Operativa / Mostrador (estilo escritorio)
│   ├── web-catalogo.html        # Demo Web 01: Catálogo comercial con carrito y pedidos
│   ├── web-institucional.html   # Demo Web 02: Sitio institucional con estimador y turnos
│   └── ia-automatizacion.html   # Suite IA: Asistente WhatsApp e inspector + Flujos ejecutables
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
│   ├── sections.css             # Estilos específicos de la landing principal
│   └── demos.css                # Estilos compartidos para entornos interactivos y vistas ABM
└── js/
    ├── config.js                # Datos de contacto y WhatsApp (única fuente de verdad)
    ├── main.js                  # Inicialización de la landing principal
    ├── data/
    │   ├── services.js          # Pilares 01 Gestión, 02 Digital y 03 Automatización
    │   ├── scope.js             # Evaluador de alcance, matriz Qué hacemos / Qué no y FAQ
    │   └── process.js           # Metodología en 4 etapas
    ├── utils/
    │   └── whatsapp.js          # Generación de enlaces de WhatsApp con contexto
    ├── components/
    │   ├── navigation.js        # Menú móvil y seguimiento de sección activa
    │   ├── servicesShowcase.js  # Renderizado y filtrado de pilares
    │   ├── scopeDiagnostic.js   # Evaluador interactivo de alcance
    │   └── faqAccordion.js      # Acordeón accesible de preguntas frecuentes
    └── demos/
        ├── hub.js               # Filtros del portal demos/index.html
        ├── storage.js           # Persistencia local y reinicio seguro de demos
        ├── presets.js           # 6 rubros adaptables (Ferretería, Indumentaria, Distribuidora, Gastronomía, Repuestos, Perfumería)
        ├── dataTransfer.js      # Importación CSV/JSON y exportación CSV, Excel, JSON y PDF nativo (Gestión)
        ├── gestionWeb.js        # Lógica del Sistema de Gestión Web
        ├── gestionApp.js        # Lógica de la Aplicación de Gestión Operativa
        ├── webCatalogo.js       # Catálogo web adaptable a 4 rubros con identidad visual propia
        ├── webInstitucional.js  # Sitio institucional adaptable a 4 rubros profesionales con turnos
        └── iaSuite.js           # Asistente de WhatsApp y automatización de tareas en lenguaje claro
```

## Cómo actualizar información rápidamente

- **Número de WhatsApp, correo o LinkedIn**: editar `js/config.js` (y actualizar el enlace de respaldo en `index.html`).
- **Agregar un cuarto pilar de servicio**: sumar un objeto en `js/data/services.js`.
- **Sumar rubros a los sistemas de gestión**: agregar una entrada en `js/demos/presets.js`.
- **Modificar preguntas del evaluador o FAQ**: editar `js/data/scope.js`.

## Vista previa local

Ejecutar desde esta carpeta:

```bash
python3 -m http.server 8080
```

Luego abrir `http://localhost:8080` en el navegador (y `http://localhost:8080/demos/` para ir directo al portal de pruebas).
