# TALVEN — Sitio Web de Presentación y Demos

Sitio institucional estático, modular y sin dependencias de compilación para **TALVEN — Asesoría y Arquitectura IT**, acompañado de cinco demos interactivas de sus servicios.

## Cómo está organizado

HTML, CSS y JavaScript nativos: sin framework, sin paso de compilación y sin dependencias.
Cada página carga sus hojas de estilo y un único módulo de entrada.

```text
talven-web/
├── index.html                   # Landing
├── 404.html                     # Página para direcciones que no existen
├── demos/                       # Portal y cinco demos interactivas
├── assets/
│   ├── icons/                   # Favicon, logotipo y sprite.svg (íconos reutilizables)
│   └── images/                  # Fotografías, `capturas/` de las demos y `compartir.png` (redes)
├── css/
│   ├── tokens.css               # Colores, tipografía y espaciado: empezar por acá
│   ├── base.css                 # Reset, foco y accesibilidad
│   ├── layout.css               # Contenedores, encabezado y pie
│   ├── components.css           # Botones, encabezados de sección y enlaces
│   ├── sections.css             # Secciones de la landing
│   ├── motion.css               # Animaciones
│   ├── demos.css                # Barra de la demo, tarjetas, tablas y formularios
│   └── demos/                   # Una hoja por demo, con sus variables al inicio
├── js/
│   ├── config.js                # Datos de contacto
│   ├── main.js                  # Entrada de la landing
│   ├── components/              # Partes interactivas de la landing
│   ├── data/                    # Textos de la landing
│   ├── utils/                   # WhatsApp, formatos, íconos, scroll, foco y botón Volver
│   └── demos/
│       ├── hub.js               # Entrada del portal
│       ├── gestionWeb.js        # Pantallas de Gestión Web
│       ├── gestionApp.js        # Pantallas de Gestión App
│       ├── gestionCore.js       # Reglas compartidas por ambas, sin DOM
│       ├── presets.js           # Datos de ejemplo de los 6 rubros de gestión
│       ├── dataTransfer.js      # Importa y descarga archivos
│       ├── xlsx.js              # Arma el archivo de Excel
│       ├── xlsxReader.js        # Lee el archivo de Excel
│       ├── pdf.js               # Arma el reporte PDF
│       ├── webCatalogo.js       # Tienda adaptable
│       ├── webInstitucional.js  # Sitio institucional, estimador y turnos
│       ├── iaSuite.js           # Asistente de WhatsApp y flujos
│       ├── data/                # Contenido de la tienda, los perfiles y el asistente
│       ├── storage.js           # Persistencia en localStorage
│       └── ui.js                # Avisos, animaciones y escape de HTML
├── scripts/serve.js             # Servidor local de `npm start`
├── tests/                       # Pruebas de reglas, formatos y contraste
└── docs/PALETA.md               # Origen y uso de los colores
```

**Idea central:** los datos (`data/`, `presets.js`) están separados de las reglas
(`gestionCore.js`) y de las pantallas. Para cambiar un texto o un precio no hace falta tocar la lógica.

## Cómo actualizar información rápidamente

- **Número de WhatsApp, correo o LinkedIn**: editar `js/config.js` (y actualizar el enlace de respaldo en `index.html`).
- **Agregar un cuarto pilar de servicio**: sumar un objeto en `js/data/services.js`.
- **Sumar rubros a los sistemas de gestión**: agregar una entrada en `js/demos/presets.js`.
- **Cambiar productos de la tienda o servicios institucionales**: editar `js/demos/data/`.
- **Cambiar colores**: editar `css/tokens.css`; ver `docs/PALETA.md`.
- **Actualizar las capturas** cuando cambie una demo: reemplazar la imagen de 1280×800 en `assets/images/capturas/`.
- **Modificar preguntas del evaluador o FAQ**: editar `js/data/scope.js`.

## Vista previa y pruebas

```bash
npm start   # muestra la dirección para abrir; si el puerto 8080 está ocupado usa el siguiente
npm test    # pruebas de reglas, archivos exportados y contraste
```

Ambos comandos requieren Node 22 o posterior y no instalan paquetes.

## Flujo de trabajo

Git Flow: cada cambio nace de `develop` en una rama `feat/`, `fix/`, `refactor/`, `style/`,
`perf/` o `docs/`, vuelve a `develop` con merge `--no-ff` y se publica en `main`.
