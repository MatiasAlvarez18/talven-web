/**
 * Controlador interactivo del sitio comercial adaptable por rubro (Demo Web 01 — TALVEN).
 * Cambia de forma integral la identidad visual, tipografía, catálogo, ilustraciones SVG,
 * contexto de carrito persistido por rubro, confirmación en pantalla y envío por WhatsApp.
 */

import { loadDemoState, saveDemoState } from './storage.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_catalogo_rubro_v2_';
const ACTIVE_RUBRO_KEY = 'web_catalogo_active_rubro_v2';

export const RUBRO_CATALOGS = Object.freeze({
  hogar: {
    id: 'hogar',
    theme: 'hogar',
    orderPrefix: 'CS',
    brandMark: 'CS',
    brandName: 'Casa Sur',
    rubroLabel: 'Hogar y Mobiliario',
    tagline: 'Hogar y Mobiliario · Palermo, CABA y envíos al país',
    eyebrow: 'Colección permanente · Objetos y Mobiliario',
    heroTitle: 'Objetos nobles y mobiliario pensado para durar en casa.',
    heroLead:
      'Explorá nuestras líneas de iluminación, muebles en madera maciza y textiles de telar nacional. Armá tu pedido online, revisá medidas y confirmalo directo por WhatsApp.',
    stat1Label: 'Catálogo activo',
    stat2Label: 'Envío bonificado',
    stat3Label: 'Despacho directo',
    stat3Value: '48 h a todo el país',
    searchPlaceholder: 'Ej: lámpara, roble, lino, CS-MOB-04...',
    notePlaceholder: 'Ej: Retiro por showroom Palermo o envío a Caballito después de las 15 h.',
    freeShippingThreshold: 260000,
    standardShippingCost: 16500,
    categories: ['Iluminación', 'Mobiliario', 'Escritorio', 'Textiles'],
    products: [
      {
        id: 'cs-ilu-01',
        sku: 'CS-ILU-01',
        name: 'Lámpara de Mesa Arco Terracota',
        category: 'Iluminación',
        price: 148500,
        stock: 9,
        featuredRank: 1,
        tag: 'Destacado',
        shortDesc: 'Luminaria de mesa con pantalla metálica satinada y brazo curvo en acero pintado al horno.',
        longDesc:
          'Diseñada para escritorios y mesas de lectura, combina luz cálida direccional con base contrapesada en hierro macizo y cable textil trenzado.',
        specs: [
          { label: 'Dimensiones', value: '42 cm alto x 24 cm diámetro' },
          { label: 'Materiales', value: 'Acero carbono y difusor opal' },
          { label: 'Terminación', value: 'Terracota mate y bronce cepillado' },
          { label: 'Portalámpara', value: 'E27 LED cálida 2700K incluida' },
          { label: 'Despacho', value: '48 h hábiles desde CABA' }
        ],
        svgType: 'lamp-arc'
      },
      {
        id: 'cs-mob-04',
        sku: 'CS-MOB-04',
        name: 'Mesa Auxiliar Trama Roble',
        category: 'Mobiliario',
        price: 264000,
        stock: 5,
        featuredRank: 2,
        tag: 'Edición de línea',
        shortDesc: 'Mesa baja de apoyo con tapa en roble hidrolaqueado y estructura tubular fina.',
        longDesc:
          'Pieza versátil para livings o salas de espera. La tapa conserva la veta natural protegida con laca poliuretánica mate de alta resistencia.',
        specs: [
          { label: 'Dimensiones', value: '55 x 55 x 48 cm' },
          { label: 'Materiales', value: 'Roble macizo 28 mm y hierro 15x15' },
          { label: 'Terminación', value: 'Hidrolaca mate natural' },
          { label: 'Peso aprox.', value: '11,4 kg (se entrega armada)' },
          { label: 'Garantía', value: '24 meses por defectos estructurales' }
        ],
        svgType: 'table-side'
      },
      {
        id: 'cs-esc-07',
        sku: 'CS-ESC-07',
        name: 'Bandeja Organizadora Cuero y Chapa',
        category: 'Escritorio',
        price: 58900,
        stock: 14,
        featuredRank: 3,
        tag: 'Más elegida',
        shortDesc: 'Bandeja modular para documentos, cuadernos y accesorios con base revestida en cuero vacuno.',
        longDesc:
          'Resuelve el orden diario sobre el escritorio sin ruido visual. El plegado en chapa calibre 18 evita deformaciones y la base antideslizante cuida la madera.',
        specs: [
          { label: 'Dimensiones', value: '32 x 23 x 4 cm' },
          { label: 'Materiales', value: 'Chapa microtexturada y cuero suela' },
          { label: 'Capacidad', value: 'Hojas A4, agenda y accesorios' },
          { label: 'Terminación', value: 'Pintura epoxi arena / nogal' },
          { label: 'Despacho', value: 'Inmediato (24 h hábiles)' }
        ],
        svgType: 'desk-tray'
      },
      {
        id: 'cs-tex-09',
        sku: 'CS-TEX-09',
        name: 'Manta Tejida Algodón Crudo 140x200',
        category: 'Textiles',
        price: 89000,
        stock: 7,
        featuredRank: 4,
        tag: 'Telar nacional',
        shortDesc: 'Tejido de punto jacquard en algodón peinado de gramaje medio con terminación fleco corto.',
        longDesc:
          'Confeccionada en telar nacional con hilado 100% algodón sin blanqueadores ópticos. Aporta textura cálida a sillones y dormitorios todo el año.',
        specs: [
          { label: 'Dimensiones', value: '140 x 200 cm' },
          { label: 'Composición', value: '100% algodón peinado 480 g/m2' },
          { label: 'Color', value: 'Crudo natural con guarda tostada' },
          { label: 'Cuidados', value: 'Lavado suave en frío, secado plano' },
          { label: 'Origen', value: 'Tejeduría Buenos Aires, Argentina' }
        ],
        svgType: 'textile-throw'
      },
      {
        id: 'cs-ilu-02',
        sku: 'CS-ILU-02',
        name: 'Aplique Lineal Bronce 90 cm',
        category: 'Iluminación',
        price: 112000,
        stock: 4,
        featuredRank: 5,
        tag: 'Últimas unidades',
        shortDesc: 'Luminaria de pared con perfil extruido minimalista y luz rasante indirecta regulable.',
        longDesc:
          'Pensada para pasillos, cabeceras o comedores. Incluye driver dimerizable interno y soporte oculto para instalación limpia sobre caja estándar.',
        specs: [
          { label: 'Dimensiones', value: '90 x 4,5 x 6 cm' },
          { label: 'Potencia', value: '18 W LED integrado (3000K)' },
          { label: 'Materiales', value: 'Aluminio anodizado y policarbonato' },
          { label: 'Montaje', value: 'Vertical u horizontal con anclaje oculto' },
          { label: 'Garantía', value: '18 meses sobre módulo LED' }
        ],
        svgType: 'lamp-linear'
      },
      {
        id: 'cs-mob-08',
        sku: 'CS-MOB-08',
        name: 'Banco Bajo Petiribí 120 cm',
        category: 'Mobiliario',
        price: 218000,
        stock: 6,
        featuredRank: 6,
        tag: 'Carpintería',
        shortDesc: 'Banco de recibidor o pie de cama realizado en madera maciza de petiribí con ensambles a caja.',
        longDesc:
          'Trabajado en taller propio con madera estacionada de petiribí. Sus bordes suavemente biselados y el estante inferior brindan apoyo cómodo para uso diario.',
        specs: [
          { label: 'Dimensiones', value: '120 x 36 x 45 cm' },
          { label: 'Materiales', value: 'Madera maciza de petiribí seleccionada' },
          { label: 'Terminación', value: 'Aceite de cera dura mate' },
          { label: 'Carga máxima', value: '180 kg distribuidos' },
          { label: 'Despacho', value: '72 h hábiles en CABA y GBA' }
        ],
        svgType: 'bench-wood'
      },
      {
        id: 'cs-tex-12',
        sku: 'CS-TEX-12',
        name: 'Set x2 Almohadones Lino Lavado 50x50',
        category: 'Textiles',
        price: 64500,
        stock: 12,
        featuredRank: 7,
        tag: 'Set x2',
        shortDesc: 'Fundas desmontables en lino prelavado con cierre invisible y relleno de vellón siliconado.',
        longDesc:
          'Con caída relajada y tacto suave desde el primer uso. Disponibles en tono arena y arcilla suave para combinar en sillones y camas.',
        specs: [
          { label: 'Dimensiones', value: '50 x 50 cm (2 unidades)' },
          { label: 'Composición', value: 'Lino 70% / Algodón 30% prelavado' },
          { label: 'Relleno', value: 'Incluido en funda de lienzo interno' },
          { label: 'Cierre', value: 'Invisible en borde inferior' },
          { label: 'Despacho', value: '24 h hábiles' }
        ],
        svgType: 'cushion-set'
      }
    ]
  },

  indumentaria: {
    id: 'indumentaria',
    theme: 'indumentaria',
    orderPrefix: 'AB',
    brandMark: 'AB',
    brandName: 'Atelier Bruma',
    rubroLabel: 'Indumentaria Urbana',
    tagline: 'Indumentaria Urbana · Colección Atemporal Buenos Aires',
    eyebrow: 'Edición Otoño / Invierno · Corte Contemporáneo',
    heroTitle: 'Prendas esenciales de moldería limpia y géneros nobles.',
    heroLead:
      'Diseñamos series cortas en sarga de algodón, lino y paño de lana con calce relajado. Seleccioná tus prendas, consultá tabla de medidas y cerrá tu pedido sin fricción.',
    stat1Label: 'Cápsula actual',
    stat2Label: 'Envío sin cargo',
    stat3Label: 'Cambios',
    stat3Value: '30 días sin costo',
    searchPlaceholder: 'Ej: sobrecamisa, lino, gabardina, AB-ABR-01...',
    notePlaceholder: 'Ej: Talle M en camisas y 42 en pantalón. Retiro por estudio Chacarita.',
    freeShippingThreshold: 180000,
    standardShippingCost: 9800,
    categories: ['Abrigos', 'Camisas', 'Pantalones', 'Accesorios'],
    products: [
      {
        id: 'ab-abr-01',
        sku: 'AB-ABR-01',
        name: 'Sobrecamisa Sarga Algodón Grafito',
        category: 'Abrigos',
        price: 118000,
        stock: 8,
        featuredRank: 1,
        tag: 'Más pedida',
        shortDesc: 'Prenda intermedia de corte recto con bolsillos plaqué frontales y botones de corozo mate.',
        longDesc:
          'Confeccionada en sarga pesada de algodón 100% con lavado enzimático suave. Funciona como abrigo liviano de entretiempo o capa principal sobre remera.',
        specs: [
          { label: 'Género', value: 'Sarga de algodón peinado 340 g/m2' },
          { label: 'Talles', value: 'S / M / L / XL (calce relajado)' },
          { label: 'Color', value: 'Grafito lavado' },
          { label: 'Detalles', value: 'Botones de corozo y costura francesa' },
          { label: 'Confección', value: 'Taller propio en Buenos Aires' }
        ],
        svgType: 'overshirt'
      },
      {
        id: 'ab-abr-04',
        sku: 'AB-ABR-04',
        name: 'Tapado Corte Recto Paño Gris',
        category: 'Abrigos',
        price: 229000,
        stock: 4,
        featuredRank: 2,
        tag: 'Serie limitada',
        shortDesc: 'Abrigo largo de solapa limpia, hombro levemente caído y forrería completa en viscosa respirable.',
        longDesc:
          'Sastrería urbana pensada para usar sobre tejidos gruesos sin perder estructura. Incluye bolsillo interno ojalado y abertura trasera.',
        specs: [
          { label: 'Género', value: 'Paño 70% lana virgen / 30% poliamida' },
          { label: 'Forrería', value: '100% viscosa tono pizarra' },
          { label: 'Talles', value: '1 (S-M) y 2 (L-XL)' },
          { label: 'Largo total', value: '106 cm desde hombro' },
          { label: 'Cuidados', value: 'Limpieza a seco recomendada' }
        ],
        svgType: 'coat-long'
      },
      {
        id: 'ab-cam-02',
        sku: 'AB-CAM-02',
        name: 'Camisa Popelín Relajada Blanca',
        category: 'Camisas',
        price: 76500,
        stock: 15,
        featuredRank: 3,
        tag: 'Esencial',
        shortDesc: 'Camisa de popelín compacto con cuello clásico limpio, cartera oculta y ruedo curvo.',
        longDesc:
          'Básico arquitectónico de algodón de fibra larga que mantiene caída nítida durante toda la jornada laboral o salida nocturna.',
        specs: [
          { label: 'Género', value: 'Popelín 100% algodón mercerizado' },
          { label: 'Talles', value: 'XS / S / M / L / XL' },
          { label: 'Color', value: 'Blanco óptico mate' },
          { label: 'Calce', value: 'Holgado con espalda con tabla central' },
          { label: 'Despacho', value: '24 h hábiles' }
        ],
        svgType: 'shirt-clean'
      },
      {
        id: 'ab-cam-06',
        sku: 'AB-CAM-06',
        name: 'Camisa Lino Mezcla Salvia',
        category: 'Camisas',
        price: 84000,
        stock: 9,
        featuredRank: 4,
        tag: 'Nuevo ingreso',
        shortDesc: 'Camisa fresca de cuello mao suave y textura slub natural en tono verde salvia apagado.',
        longDesc:
          'Su mezcla equilibrada de lino y algodón reduce el arrugado excesivo manteniendo frescura y caída estructurada.',
        specs: [
          { label: 'Género', value: '55% lino europeo / 45% algodón' },
          { label: 'Talles', value: 'S / M / L / XL' },
          { label: 'Color', value: 'Salvia mineral' },
          { label: 'Botones', value: 'Nácar natural tono humo' },
          { label: 'Lavado', value: 'Pre-lavada (no encoge)' }
        ],
        svgType: 'shirt-clean'
      },
      {
        id: 'ab-pan-03',
        sku: 'AB-PAN-03',
        name: 'Pantalón Pinzado Gabardina Negra',
        category: 'Pantalones',
        price: 98000,
        stock: 11,
        featuredRank: 5,
        tag: 'Destacado',
        shortDesc: 'Pantalón de tiro medio-alto con doble pinza frontal y pierna cónica limpia hasta el tobillo.',
        longDesc:
          'Gabardina de algodón con mínimo porcentaje de elastano para acompañar el movimiento diario sin ceder en rodillas.',
        specs: [
          { label: 'Género', value: 'Gabardina 98% algodón / 2% elastano' },
          { label: 'Talles', value: '38 / 40 / 42 / 44 / 46' },
          { label: 'Color', value: 'Negro profundo' },
          { label: 'Bolsillos', value: '2 laterales diagonales + 2 ojal traseros' },
          { label: 'Cambios', value: 'Cambio de talle sin cargo en 30 días' }
        ],
        svgType: 'trousers'
      },
      {
        id: 'ab-pan-07',
        sku: 'AB-PAN-07',
        name: 'Pantalón Wide Leg Denim Crudo',
        category: 'Pantalones',
        price: 104500,
        stock: 7,
        featuredRank: 6,
        tag: 'Denim 13 oz',
        shortDesc: 'Corte ancho recto en denim crudo sin teñir con costuras al tono y calce estructurado.',
        longDesc:
          'Tejido rígido de 13 onzas que se adapta gradualmente al cuerpo. Conserva motas naturales de la semilla del algodón.',
        specs: [
          { label: 'Género', value: 'Denim 100% algodón crudo 13 oz' },
          { label: 'Talles', value: '36 / 38 / 40 / 42 / 44' },
          { label: 'Color', value: 'Crudo natural sin blanquear' },
          { label: 'Avíos', value: 'Cierre metálico YKK níquel mate' },
          { label: 'Despacho', value: '24 a 48 h hábiles' }
        ],
        svgType: 'trousers'
      },
      {
        id: 'ab-acc-05',
        sku: 'AB-ACC-05',
        name: 'Tote Bag Lona Encerada 16 oz',
        category: 'Accesorios',
        price: 54000,
        stock: 13,
        featuredRank: 7,
        tag: 'Uso diario',
        shortDesc: 'Bolso estructurado con funda interna acolchada para notebook de hasta 16" y correas reforzadas.',
        longDesc:
          'Lona de algodón pesada con tratamiento repelente al agua, base doble y bolsillo interior con cierre para llaves y billetera.',
        specs: [
          { label: 'Dimensiones', value: '41 x 34 x 13 cm' },
          { label: 'Material', value: 'Lona de algodón 16 oz encerada' },
          { label: 'Capacidad', value: 'Notebook hasta 16" + carpetas A4' },
          { label: 'Color', value: 'Negro carbón con interior gris' },
          { label: 'Origen', value: 'Marroquinería local CABA' }
        ],
        svgType: 'tote-bag'
      }
    ]
  },

  gastronomia: {
    id: 'gastronomia',
    theme: 'gastronomia',
    orderPrefix: 'AM',
    brandMark: 'AM',
    brandName: 'Almacén del Molino',
    rubroLabel: 'Gastronomía y Café',
    tagline: 'Tostadero, Panadería de Masa Madre y Despensa · CABA',
    eyebrow: 'Tueste semanal · Hornada diaria desde las 7 h',
    heroTitle: 'Café de especialidad, pan de fermentación lenta y despensa noble.',
    heroLead:
      'Tostamos lotes frescos todas las semanas y horneamos masa madre a diario. Armá tu pedido para retirar por el local o recibir en el día dentro de CABA.',
    stat1Label: 'Productos frescos',
    stat2Label: 'Envío bonificado',
    stat3Label: 'Entregas',
    stat3Value: 'En el día en CABA',
    searchPlaceholder: 'Ej: café Colombia, masa madre, oliva, box...',
    notePlaceholder: 'Ej: Molido para filtro V60 o prensa francesa. Entregar entre 10 y 13 h.',
    freeShippingThreshold: 65000,
    standardShippingCost: 4900,
    categories: ['Café de Especialidad', 'Panadería', 'Despensa', 'Combos'],
    products: [
      {
        id: 'am-caf-01',
        sku: 'AM-CAF-01',
        name: 'Café en Grano Colombia Huila 250 g',
        category: 'Café de Especialidad',
        price: 21500,
        stock: 22,
        featuredRank: 1,
        tag: 'Tueste semanal',
        shortDesc: 'Lote lavado de altura con notas a panela, mandarina madura y cacao suave. Ideal filtrado.',
        longDesc:
          'Cosecha reciente de pequeños productores de Huila (1.750 msnm). Tueste medio claro en tandas chicas con válvula desgasificadora. Podés pedirlo en grano o molido a medida.',
        specs: [
          { label: 'Peso neto', value: '250 g (bolsa con válvula y cierre)' },
          { label: 'Varietal', value: 'Caturra y Castillo · Proceso Lavado' },
          { label: 'Perfil de taza', value: 'Panela, cítrico dulce y chocolate' },
          { label: 'Molienda', value: 'En grano, espresso, moka o filtro' },
          { label: 'Fecha de tueste', value: 'Menos de 5 días al despacho' }
        ],
        svgType: 'coffee-bag'
      },
      {
        id: 'am-caf-03',
        sku: 'AM-CAF-03',
        name: 'Blend Espresso Tostadero 500 g',
        category: 'Café de Especialidad',
        price: 36800,
        stock: 16,
        featuredRank: 2,
        tag: 'Ideal leche',
        shortDesc: 'Corte balanceado Brasil + Perú con cuerpo cremoso, baja acidez y final a avellana tostada.',
        longDesc:
          'Nuestro blend de barra desarrollado para máquinas espresso, cafetera italiana y bebidas con leche. Dulzor redondo y crema persistente.',
        specs: [
          { label: 'Peso neto', value: '500 g' },
          { label: 'Origen', value: 'Sul de Minas (Brasil) y Cajamarca (Perú)' },
          { label: 'Nivel de tueste', value: 'Medio (perfil espresso balanceado)' },
          { label: 'Notas', value: 'Avellana, caramelo y chocolate amargo' },
          { label: 'Rendimiento', value: 'Aprox. 28 a 32 tazas dobles' }
        ],
        svgType: 'coffee-bag'
      },
      {
        id: 'am-pan-02',
        sku: 'AM-PAN-02',
        name: 'Hogaza de Masa Madre 900 g',
        category: 'Panadería',
        price: 8400,
        stock: 18,
        featuredRank: 3,
        tag: 'Horneado hoy',
        shortDesc: 'Pan de campo con 24 horas de fermentación en frío, corteza crocante y miga húmeda alveolada.',
        longDesc:
          'Elaborada con harina orgánica molida a la piedra, agua filtrada y sal marina. Sin levadura comercial ni conservantes; se mantiene fresca 3 a 4 días.',
        specs: [
          { label: 'Peso aprox.', value: '900 g (pieza entera o rebanada)' },
          { label: 'Fermentación', value: '24 horas con fermento natural' },
          { label: 'Harinas', value: '80% trigo orgánico / 20% integral' },
          { label: 'Conservación', value: 'Bolsa de lienzo o freezer en rodajas' },
          { label: 'Disponibilidad', value: 'Retiro y envío diario desde 9 h' }
        ],
        svgType: 'bread-loaf'
      },
      {
        id: 'am-pan-05',
        sku: 'AM-PAN-05',
        name: 'Caja x6 Medialunas de Manteca',
        category: 'Panadería',
        price: 11200,
        stock: 14,
        featuredRank: 4,
        tag: 'Fermentación lenta',
        shortDesc: 'Hojaldre laminado con manteca de primera calidad y almíbar liviano de naranja y vainilla.',
        longDesc:
          'Masa reposada 18 horas antes del horneado para lograr capas aireadas y sabor limpio a manteca, sin exceso de azúcar.',
        specs: [
          { label: 'Presentación', value: 'Caja de cartón kraft x 6 unidades' },
          { label: 'Ingrediente clave', value: '100% manteca (sin margarina)' },
          { label: 'Terminación', value: 'Almíbar artesanal de cítricos' },
          { label: 'Consumo ideal', value: 'Dentro de las 24 h o tibias al horno' },
          { label: 'Alérgenos', value: 'Trigo, lácteos y huevo' }
        ],
        svgType: 'pastry-box'
      },
      {
        id: 'am-des-04',
        sku: 'AM-DES-04',
        name: 'Aceite de Oliva Extra Virgen Mendoza 500 ml',
        category: 'Despensa',
        price: 18900,
        stock: 15,
        featuredRank: 5,
        tag: 'Cosecha temprana',
        shortDesc: 'Varietal Arauco y Arbequina de primera prensada en frío con notas herbáceas y picor sutil.',
        longDesc:
          'Producido en Maipú, Mendoza, y envasado en botella oscura para preservar polifenoles y aromas frescos. Ideal para pan de campo, ensaladas y terminación de platos.',
        specs: [
          { label: 'Contenido', value: 'Botella vidrio oscuro 500 ml' },
          { label: 'Acidez libre', value: 'Menor a 0,25%' },
          { label: 'Origen', value: 'Maipú, Mendoza, Argentina' },
          { label: 'Extracción', value: 'Prensado en frío mecánico' },
          { label: 'Maridaje', value: 'Panificados, vegetales asados y quesos' }
        ],
        svgType: 'olive-bottle'
      },
      {
        id: 'am-des-07',
        sku: 'AM-DES-07',
        name: 'Dulce de Leche Artesanal de Campo 450 g',
        category: 'Despensa',
        price: 9600,
        stock: 20,
        featuredRank: 6,
        tag: 'Tambo propio',
        shortDesc: 'Cocción lenta en paila de cobre con leche entera de pastura y chaucha de vainilla natural.',
        longDesc:
          'Textura sedosa y color caramelo profundo sin espesantes ni colorantes. Elaborado en pequeños lotes en la cuenca de Lobos.',
        specs: [
          { label: 'Envase', value: 'Frasco de vidrio reutilizable 450 g' },
          { label: 'Ingredientes', value: 'Leche entera, azúcar, vainilla natural' },
          { label: 'Libre de gluten', value: 'Sin TACC certificado' },
          { label: 'Origen', value: 'Lobos, Provincia de Buenos Aires' },
          { label: 'Vencimiento', value: '90 días cerrado en lugar fresco' }
        ],
        svgType: 'jar-artisan'
      },
      {
        id: 'am-cmb-01',
        sku: 'AM-CMB-01',
        name: 'Box Desayuno del Molino para Dos',
        category: 'Combos',
        price: 42500,
        stock: 9,
        featuredRank: 7,
        tag: 'Para regalar',
        shortDesc: 'Incluye café Colombia 250 g, hogaza de masa madre, 4 medialunas de manteca y dulce de leche.',
        longDesc:
          'Nuestra caja curada lista para resolver el fin de semana o enviar como regalo corporativo con tarjeta dedicatoria impresa sin cargo.',
        specs: [
          { label: 'Incluye', value: 'Café 250 g + Hogaza + 4 medialunas + DDL' },
          { label: 'Porciones', value: 'Abundante para 2 a 3 personas' },
          { label: 'Presentación', value: 'Caja rígida con tarjeta personalizable' },
          { label: 'Molienda café', value: 'A elección en las notas del pedido' },
          { label: 'Entrega', value: 'Programable en franja de 2 horas' }
        ],
        svgType: 'gift-box'
      }
    ]
  },

  tecnologia: {
    id: 'tecnologia',
    theme: 'tecnologia',
    orderPrefix: 'NA',
    brandMark: 'NA',
    brandName: 'Núcleo Audio & Setup',
    rubroLabel: 'Tecnología y Accesorios',
    tagline: 'Audio de Estudio y Equipamiento de Escritorio · Envíos Asegurados',
    eyebrow: 'Hardware Seleccionado · Garantía Oficial 12 Meses',
    heroTitle: 'Audio preciso y periféricos sobrios para trabajar sin distracciones.',
    heroLead:
      'Equipamiento probado para home office, edición y estudio. Compará especificaciones técnicas, armá tu setup y cerrá el pedido con asesoramiento directo por WhatsApp.',
    stat1Label: 'Equipos en stock',
    stat2Label: 'Envío asegurado gratis',
    stat3Label: 'Respaldo',
    stat3Value: 'Garantía 12 meses AR',
    searchPlaceholder: 'Ej: auriculares, teclado 75%, USB-C, GaN...',
    notePlaceholder: 'Ej: Factura A con CUIT o preferencia de switch táctil/lineal.',
    freeShippingThreshold: 220000,
    standardShippingCost: 12500,
    categories: ['Audio', 'Teclados', 'Escritorio', 'Conectividad'],
    products: [
      {
        id: 'na-aud-01',
        sku: 'NA-AUD-01',
        name: 'Auriculares Over-Ear ANC Studio One',
        category: 'Audio',
        price: 189000,
        stock: 10,
        featuredRank: 1,
        tag: 'Destacado',
        shortDesc: 'Cancelación activa híbrida de 42 dB, conexión multipunto Bluetooth 5.3 y entrada USB-C lossless.',
        longDesc:
          'Drivers dinámicos de 40 mm calibrados con respuesta equilibrada para videollamadas largas, mezcla liviana y viajes. Almohadillas de espuma viscoelástica reemplazables.',
        specs: [
          { label: 'Autonomía', value: 'Hasta 55 h (40 h con ANC activo)' },
          { label: 'Conectividad', value: 'Bluetooth 5.3 Multipunto + Jack 3.5 mm + USB-C' },
          { label: 'Micrófonos', value: '4 mics con reducción de ruido ambiental' },
          { label: 'Peso', value: '262 g con estuche rígido incluido' },
          { label: 'Garantía', value: '12 meses oficial en Argentina' }
        ],
        svgType: 'headphones'
      },
      {
        id: 'na-aud-04',
        sku: 'NA-AUD-04',
        name: 'Monitores Activos Compactos Par 60W',
        category: 'Audio',
        price: 248000,
        stock: 5,
        featuredRank: 2,
        tag: 'Par estéreo',
        shortDesc: 'Par de monitores de escritorio con woofer de 3,5", tweeter de seda y entradas balanceadas TRS.',
        longDesc:
          'Pensados para escritorios compactos que exigen claridad vocal e imagen estéreo real sin ocupar media mesa. Control de volumen frontal y salida de auriculares.',
        specs: [
          { label: 'Potencia RMS', value: '60 W totales (30 W por canal Clase D)' },
          { label: 'Respuesta', value: '62 Hz - 20 kHz (+/- 3 dB)' },
          { label: 'Entradas', value: 'TRS balanceado, RCA y Aux frontal' },
          { label: 'Dimensiones', value: '14 x 21 x 16 cm cada unidad' },
          { label: 'Incluye', value: 'Pads aislantes y cable interconexión' }
        ],
        svgType: 'speakers'
      },
      {
        id: 'na-tec-02',
        sku: 'NA-TEC-02',
        name: 'Teclado Mecánico 75% Aluminio Hot-Swap',
        category: 'Teclados',
        price: 156000,
        stock: 8,
        featuredRank: 3,
        tag: 'Tri-Mode',
        shortDesc: 'Chasis mecanizado en aluminio, montaje gasket silencioso, switches intercambiables y perilla de volumen.',
        longDesc:
          'Compatible con macOS y Windows mediante selector físico. Batería de 4000 mAh, keycaps PBT doble inyección y perfil acústico limpio para oficina o estudio.',
        specs: [
          { label: 'Formato', value: '75% compacto (82 teclas + perilla)' },
          { label: 'Conexión', value: 'USB-C cableado, 2.4 GHz y Bluetooth 5.1' },
          { label: 'Switches', value: 'Lineales lubricados de fábrica (Hot-Swap)' },
          { label: 'Compatibilidad', value: 'macOS, Windows y Linux (QMK/VIA)' },
          { label: 'Peso', value: '1,32 kg (cuerpo aluminio CNC)' }
        ],
        svgType: 'keyboard'
      },
      {
        id: 'na-esc-03',
        sku: 'NA-ESC-03',
        name: 'Brazo Articulado Monitor hasta 34"',
        category: 'Escritorio',
        price: 74500,
        stock: 12,
        featuredRank: 4,
        tag: 'Ergonomía',
        shortDesc: 'Pistón a gas regulable para pantallas de 17" a 34" con canal oculto para cables y prensa C-Clamp.',
        longDesc:
          'Libera superficie de escritorio y corrige la postura cervical al permitir ajuste fluido de altura, inclinación y rotación vertical 90 grados.',
        specs: [
          { label: 'Capacidad', value: 'Monitores de 2 a 10 kg (VESA 75/100)' },
          { label: 'Compatibilidad', value: '17" hasta 34" ultrawide' },
          { label: 'Fijación', value: 'Prensa borde (10-80 mm) o pasa-cables' },
          { label: 'Material', value: 'Aluminio fundido negro grafito mate' },
          { label: 'Instalación', value: 'Kit completo de llaves y tornillos' }
        ],
        svgType: 'monitor-arm'
      },
      {
        id: 'na-esc-06',
        sku: 'NA-ESC-06',
        name: 'Desk Mat Fieltro Merino 90x40 cm',
        category: 'Escritorio',
        price: 38900,
        stock: 19,
        featuredRank: 5,
        tag: 'Setup limpio',
        shortDesc: 'Alfombrilla extendida de fieltro de lana prensada con base antideslizante de caucho natural.',
        longDesc:
          'Delimita visualmente el área de trabajo, amortigua la acústica del teclado y protege la tapa del escritorio frente a rayaduras y frío.',
        specs: [
          { label: 'Dimensiones', value: '90 x 40 cm · Espesor 4 mm' },
          { label: 'Superficie', value: 'Fieltro mezcla merino anti-pilling' },
          { label: 'Base', value: 'Caucho natural texturado antideslizante' },
          { label: 'Color', value: 'Gris antracita melange' },
          { label: 'Despacho', value: '24 h hábiles en tubo protector' }
        ],
        svgType: 'desk-mat'
      },
      {
        id: 'na-con-01',
        sku: 'NA-CON-01',
        name: 'Hub USB-C 8 en 1 HDMI 4K + PD 100W',
        category: 'Conectividad',
        price: 69000,
        stock: 14,
        featuredRank: 6,
        tag: 'Un solo cable',
        shortDesc: 'Concentrador de aluminio con HDMI 4K 60Hz, Ethernet Gigabit, lector SD/microSD y carga 100W.',
        longDesc:
          'Conectá monitor externo, red cableada, memorias y alimentación a tu notebook usando un único puerto USB-C sin perder estabilidad de señal.',
        specs: [
          { label: 'Video', value: 'HDMI 4K a 60 Hz' },
          { label: 'Puertos', value: '3x USB-A 3.2, 1x USB-C PD 100W, RJ45' },
          { label: 'Tarjetas', value: 'Lector SD + microSD UHS-I simultáneo' },
          { label: 'Cuerpo', value: 'Aluminio disipador con cable trenzado' },
          { label: 'Compatibilidad', value: 'MacBook, Windows USB-C y iPad Pro' }
        ],
        svgType: 'usb-hub'
      },
      {
        id: 'na-con-05',
        sku: 'NA-CON-05',
        name: 'Cargador GaN 100W 3 Puertos USB-C',
        category: 'Conectividad',
        price: 62500,
        stock: 11,
        featuredRank: 7,
        tag: 'Norma IRAM AR',
        shortDesc: 'Fuente compacta de nitruro de galio con ficha argentina homologada y carga rápida simultánea.',
        longDesc:
          'Reemplaza el cargador voluminoso de la notebook y alimenta hasta tres dispositivos a la vez con distribución inteligente de potencia y protección térmica.',
        specs: [
          { label: 'Potencia total', value: '100 W Power Delivery 3.0 + PPS' },
          { label: 'Salidas', value: '2x USB-C (hasta 100W) + 1x USB-A' },
          { label: 'Ficha', value: 'Patas oblicuas norma argentina IRAM' },
          { label: 'Incluye', value: 'Cable USB-C a USB-C 100W de 1,8 m' },
          { label: 'Garantía', value: '12 meses oficial' }
        ],
        svgType: 'gan-charger'
      }
    ]
  }
});

const DEFAULT_RUBRO_ID = 'hogar';

const state = {
  rubroId: DEFAULT_RUBRO_ID,
  search: '',
  category: 'Todas',
  sort: 'featured',
  cart: {},
  customerName: '',
  customerNote: '',
  lastConfirmedOrder: null,
  modalProductId: null,
  modalQty: 1
};

let toastTimer = null;
let lastFocusedElement = null;

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatArs(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}

function getActiveRubro() {
  return RUBRO_CATALOGS[state.rubroId] || RUBRO_CATALOGS[DEFAULT_RUBRO_ID];
}

function showToast(message) {
  const el = document.getElementById('demo-toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

/**
 * Carga el estado persistido del carrito y datos del cliente para un rubro específico.
 *
 * Precondiciones:
 * - `rubroId` corresponde a una clave existente en `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza `state.cart`, `state.customerName`, `state.customerNote` y `state.lastConfirmedOrder`
 *   descartando productos inválidos o cantidades fuera de stock.
 */
function loadRubroState(rubroId) {
  const rubro = RUBRO_CATALOGS[rubroId] || RUBRO_CATALOGS[DEFAULT_RUBRO_ID];
  const saved = loadDemoState(STORAGE_PREFIX + rubro.id, () => ({
    cart: {},
    customerName: '',
    customerNote: '',
    lastConfirmedOrder: null
  }));

  const validCart = {};
  if (saved.cart && typeof saved.cart === 'object') {
    rubro.products.forEach((product) => {
      const qty = Number(saved.cart[product.id]);
      if (Number.isInteger(qty) && qty > 0) {
        validCart[product.id] = Math.min(qty, product.stock);
      }
    });
  }

  state.cart = validCart;
  state.customerName = typeof saved.customerName === 'string' ? saved.customerName : '';
  state.customerNote = typeof saved.customerNote === 'string' ? saved.customerNote : '';
  state.lastConfirmedOrder =
    saved.lastConfirmedOrder && typeof saved.lastConfirmedOrder === 'object' ? saved.lastConfirmedOrder : null;
}

/**
 * Guarda en localStorage el contexto de pedido del rubro activo.
 *
 * Precondiciones:
 * - `state.rubroId` identifica el rubro activo.
 *
 * Postcondiciones:
 * - Persiste carrito, datos opcionales del cliente y último pedido confirmado bajo la clave del rubro.
 */
function persistRubroState() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, {
    cart: state.cart,
    customerName: state.customerName,
    customerNote: state.customerNote,
    lastConfirmedOrder: state.lastConfirmedOrder
  });
}

/**
 * Genera una ilustración SVG limpia tematizada con las variables CSS del rubro activo.
 *
 * Precondiciones:
 * - `svgType` es un identificador de diseño válido y `label` describe el producto.
 *
 * Postcondiciones:
 * - Devuelve una cadena SVG accesible que utiliza `--site-brand`, `--site-accent`, `--site-ink` y `--site-border`.
 */
function renderProductSvg(svgType, label) {
  const commonOpen = `<svg viewBox="0 0 320 200" fill="none" role="img" aria-label="${escapeHtml(label)}">
    <rect width="320" height="200" fill="var(--site-surface-alt)" />
    <path d="M0 164H320" stroke="var(--site-border)" stroke-width="1" />`;

  const shapes = {
    'lamp-arc': `
      <ellipse cx="122" cy="164" rx="44" ry="8" fill="var(--site-brand)" fill-opacity="0.16" />
      <rect x="92" y="152" width="60" height="12" rx="2" fill="var(--site-brand)" />
      <path d="M122 152V84C122 50 150 38 186 44C202 47 212 56 216 68" stroke="var(--site-ink)" stroke-width="4" stroke-linecap="round" />
      <path d="M188 70H244L232 96H200L188 70Z" fill="var(--site-brand)" />
      <path d="M200 96L180 156H252L232 96H200Z" fill="var(--site-accent)" fill-opacity="0.22" />
      <circle cx="216" cy="96" r="6" fill="var(--site-accent)" />`,
    'table-side': `
      <rect x="76" y="72" width="168" height="14" rx="2" fill="var(--site-brand)" />
      <rect x="84" y="86" width="152" height="5" fill="var(--site-accent)" fill-opacity="0.5" />
      <path d="M96 86V162M224 86V162" stroke="var(--site-ink)" stroke-width="3.5" />
      <path d="M96 132H224" stroke="var(--site-ink)" stroke-width="2" />
      <rect x="112" y="124" width="96" height="8" fill="var(--site-brand)" fill-opacity="0.25" />`,
    'desk-tray': `
      <polygon points="74,122 246,122 232,154 88,154" fill="var(--site-brand)" />
      <polygon points="88,108 232,108 246,122 74,122" fill="var(--site-accent)" fill-opacity="0.35" stroke="var(--site-ink)" stroke-width="1.5" />
      <rect x="104" y="84" width="64" height="32" rx="2" fill="var(--site-surface)" stroke="var(--site-ink)" stroke-width="1.5" />
      <path d="M114 96H156M114 104H144" stroke="var(--site-ink-subtle)" stroke-width="1.5" />
      <rect x="180" y="96" width="38" height="20" rx="2" fill="var(--site-brand)" fill-opacity="0.25" stroke="var(--site-brand)" stroke-width="1.5" />`,
    'textile-throw': `
      <rect x="86" y="48" width="148" height="106" rx="4" fill="var(--site-surface)" stroke="var(--site-brand)" stroke-width="2" />
      <rect x="98" y="62" width="124" height="20" fill="var(--site-brand)" fill-opacity="0.16" />
      <rect x="98" y="92" width="124" height="14" fill="var(--site-accent)" fill-opacity="0.34" />
      <rect x="98" y="116" width="124" height="22" fill="var(--site-brand)" fill-opacity="0.22" />
      <path d="M96 154V166M112 154V166M128 154V166M144 154V166M160 154V166M176 154V166M192 154V166M208 154V166M224 154V166" stroke="var(--site-ink-muted)" stroke-width="1.8" />`,
    'lamp-linear': `
      <rect x="52" y="88" width="216" height="18" rx="3" fill="var(--site-brand)" />
      <rect x="58" y="106" width="204" height="5" fill="var(--site-accent)" />
      <polygon points="58,111 262,111 282,158 38,158" fill="var(--site-accent)" fill-opacity="0.18" />
      <rect x="92" y="76" width="16" height="12" fill="var(--site-ink)" />
      <rect x="212" y="76" width="16" height="12" fill="var(--site-ink)" />`,
    'bench-wood': `
      <rect x="56" y="88" width="208" height="16" rx="2" fill="var(--site-brand)" />
      <rect x="74" y="104" width="14" height="58" fill="var(--site-ink)" />
      <rect x="232" y="104" width="14" height="58" fill="var(--site-ink)" />
      <rect x="88" y="136" width="144" height="8" fill="var(--site-accent)" fill-opacity="0.45" />`,
    'cushion-set': `
      <rect x="78" y="64" width="94" height="94" rx="10" fill="var(--site-brand)" fill-opacity="0.88" />
      <rect x="148" y="74" width="94" height="88" rx="10" fill="var(--site-surface)" stroke="var(--site-brand)" stroke-width="2" />
      <path d="M164 118H226" stroke="var(--site-accent)" stroke-width="2" stroke-dasharray="4 4" />`,
    overshirt: `
      <path d="M126 42L92 58L74 114L96 122L108 86V162H212V86L224 122L246 114L228 58L194 42L160 56L126 42Z" fill="var(--site-brand)" />
      <path d="M160 56V162" stroke="var(--site-on-brand)" stroke-opacity="0.45" stroke-width="1.5" />
      <rect x="118" y="84" width="28" height="30" stroke="var(--site-on-brand)" stroke-opacity="0.55" stroke-width="1.5" />
      <rect x="174" y="84" width="28" height="30" stroke="var(--site-on-brand)" stroke-opacity="0.55" stroke-width="1.5" />
      <circle cx="160" cy="78" r="2.5" fill="var(--site-accent)" />
      <circle cx="160" cy="102" r="2.5" fill="var(--site-accent)" />
      <circle cx="160" cy="126" r="2.5" fill="var(--site-accent)" />`,
    'coat-long': `
      <path d="M130 34L94 50L78 118L100 124L110 82L104 174H216L210 82L220 124L242 118L226 50L190 34L160 66L130 34Z" fill="var(--site-ink)" fill-opacity="0.86" />
      <path d="M130 34L148 82L160 66L172 82L190 34" stroke="var(--site-surface)" stroke-width="1.8" />
      <path d="M160 66V174" stroke="var(--site-surface)" stroke-opacity="0.4" stroke-width="1.4" />
      <path d="M116 120H142M178 120H204" stroke="var(--site-accent)" stroke-width="2" />`,
    'shirt-clean': `
      <path d="M128 42L96 56L80 112L102 118L112 84V160H208V84L218 118L240 112L224 56L192 42L160 54L128 42Z" fill="var(--site-surface)" stroke="var(--site-brand)" stroke-width="2" />
      <path d="M128 42L160 64L192 42" stroke="var(--site-accent)" stroke-width="2" />
      <path d="M160 64V160" stroke="var(--site-border-strong)" stroke-width="1.5" />`,
    trousers: `
      <path d="M116 40H204L214 168H172L160 94L148 168H106L116 40Z" fill="var(--site-brand)" />
      <path d="M116 54H204" stroke="var(--site-on-brand)" stroke-opacity="0.5" stroke-width="1.5" />
      <path d="M136 54V92M184 54V92" stroke="var(--site-accent)" stroke-width="1.8" />`,
    'tote-bag': `
      <path d="M128 74V54C128 38 140 30 160 30C180 30 192 38 192 54V74" stroke="var(--site-ink)" stroke-width="3.5" />
      <rect x="96" y="72" width="128" height="92" fill="var(--site-brand)" />
      <rect x="96" y="138" width="128" height="26" fill="var(--site-accent)" fill-opacity="0.7" />
      <rect x="140" y="94" width="40" height="24" stroke="var(--site-on-brand)" stroke-opacity="0.55" stroke-width="1.5" />`,
    'coffee-bag': `
      <path d="M112 46H208L216 164H104L112 46Z" fill="var(--site-brand)" />
      <rect x="112" y="38" width="96" height="10" fill="var(--site-accent)" />
      <rect x="122" y="74" width="76" height="58" rx="3" fill="var(--site-surface)" />
      <path d="M134 94H186M134 106H176M134 118H164" stroke="var(--site-brand)" stroke-width="2" />
      <circle cx="160" cy="61" r="4" fill="var(--site-accent)" />`,
    'bread-loaf': `
      <path d="M74 146C74 96 112 68 160 68C208 68 246 96 246 146C246 156 238 162 226 162H94C82 162 74 156 74 146Z" fill="var(--site-accent)" />
      <path d="M114 82C126 94 134 108 136 122M152 74C164 88 172 104 174 120M190 84C200 96 206 108 208 122" stroke="var(--site-surface)" stroke-width="3" stroke-linecap="round" />`,
    'pastry-box': `
      <rect x="76" y="82" width="168" height="78" rx="4" fill="var(--site-surface)" stroke="var(--site-brand)" stroke-width="2" />
      <path d="M76 104H244" stroke="var(--site-brand)" stroke-width="2" />
      <path d="M108 142C116 122 132 122 140 142M144 142C152 122 168 122 176 142M180 142C188 122 204 122 212 142" stroke="var(--site-accent)" stroke-width="4" stroke-linecap="round" />
      <rect x="136" y="72" width="48" height="10" rx="2" fill="var(--site-accent)" />`,
    'olive-bottle': `
      <rect x="148" y="34" width="24" height="14" rx="2" fill="var(--site-accent)" />
      <path d="M148 48H172V72L192 92V162H128V92L148 72V48Z" fill="var(--site-brand)" />
      <rect x="136" y="100" width="48" height="44" rx="2" fill="var(--site-surface)" />
      <circle cx="160" cy="116" r="6" fill="var(--site-accent)" />
      <path d="M144 132H176" stroke="var(--site-brand)" stroke-width="2" />`,
    'jar-artisan': `
      <rect x="116" y="54" width="88" height="14" rx="3" fill="var(--site-brand)" />
      <rect x="108" y="68" width="104" height="94" rx="14" fill="var(--site-accent)" fill-opacity="0.88" />
      <rect x="122" y="92" width="76" height="46" rx="3" fill="var(--site-surface)" />
      <path d="M134 110H186M142 122H178" stroke="var(--site-brand)" stroke-width="2" />`,
    'gift-box': `
      <rect x="82" y="68" width="156" height="94" rx="4" fill="var(--site-brand)" />
      <rect x="76" y="58" width="168" height="22" rx="3" fill="var(--site-accent)" />
      <rect x="152" y="58" width="16" height="104" fill="var(--site-surface)" fill-opacity="0.85" />
      <path d="M160 58C144 40 128 42 132 58M160 58C176 40 192 42 188 58" stroke="var(--site-brand)" stroke-width="3" stroke-linecap="round" />`,
    headphones: `
      <path d="M104 112V94C104 60 128 40 160 40C192 40 216 60 216 94V112" stroke="var(--site-brand)" stroke-width="8" stroke-linecap="round" />
      <rect x="88" y="102" width="28" height="54" rx="12" fill="var(--site-brand)" />
      <rect x="204" y="102" width="28" height="54" rx="12" fill="var(--site-brand)" />
      <rect x="112" y="108" width="8" height="42" rx="4" fill="var(--site-accent)" />
      <rect x="200" y="108" width="8" height="42" rx="4" fill="var(--site-accent)" />`,
    speakers: `
      <rect x="76" y="54" width="70" height="108" rx="6" fill="var(--site-brand)" />
      <rect x="174" y="54" width="70" height="108" rx="6" fill="var(--site-brand)" />
      <circle cx="111" cy="84" r="11" fill="var(--site-accent)" />
      <circle cx="111" cy="126" r="20" stroke="var(--site-surface)" stroke-width="2.5" />
      <circle cx="111" cy="126" r="7" fill="var(--site-surface)" fill-opacity="0.7" />
      <circle cx="209" cy="84" r="11" fill="var(--site-accent)" />
      <circle cx="209" cy="126" r="20" stroke="var(--site-surface)" stroke-width="2.5" />
      <circle cx="209" cy="126" r="7" fill="var(--site-surface)" fill-opacity="0.7" />`,
    keyboard: `
      <rect x="52" y="66" width="216" height="82" rx="8" fill="var(--site-brand)" />
      <rect x="64" y="78" width="160" height="12" rx="2" fill="var(--site-surface)" fill-opacity="0.88" />
      <rect x="64" y="96" width="192" height="12" rx="2" fill="var(--site-surface)" fill-opacity="0.78" />
      <rect x="64" y="114" width="192" height="12" rx="2" fill="var(--site-surface)" fill-opacity="0.78" />
      <rect x="96" y="132" width="110" height="10" rx="2" fill="var(--site-accent)" />
      <circle cx="242" cy="84" r="7" fill="var(--site-accent)" />`,
    'monitor-arm': `
      <rect x="86" y="42" width="148" height="84" rx="4" fill="var(--site-brand)" />
      <rect x="94" y="50" width="132" height="68" rx="2" fill="var(--site-accent)" fill-opacity="0.22" />
      <path d="M160 126V146L194 162" stroke="var(--site-ink)" stroke-width="6" stroke-linecap="round" />
      <rect x="180" y="156" width="34" height="10" rx="2" fill="var(--site-accent)" />`,
    'desk-mat': `
      <rect x="46" y="64" width="228" height="92" rx="6" fill="var(--site-brand)" fill-opacity="0.88" />
      <rect x="74" y="88" width="116" height="44" rx="4" fill="var(--site-surface)" fill-opacity="0.2" stroke="var(--site-surface)" stroke-width="1.5" />
      <rect x="208" y="94" width="24" height="36" rx="12" fill="var(--site-accent)" />`,
    'usb-hub': `
      <rect x="78" y="84" width="164" height="44" rx="8" fill="var(--site-brand)" />
      <rect x="96" y="100" width="18" height="10" rx="2" fill="var(--site-surface)" />
      <rect x="124" y="100" width="18" height="10" rx="2" fill="var(--site-surface)" />
      <rect x="152" y="100" width="24" height="10" rx="2" fill="var(--site-accent)" />
      <rect x="186" y="100" width="16" height="10" rx="2" fill="var(--site-surface)" />
      <rect x="210" y="100" width="16" height="10" rx="2" fill="var(--site-surface)" />
      <path d="M78 106H52" stroke="var(--site-accent)" stroke-width="4" stroke-linecap="round" />`,
    'gan-charger': `
      <rect x="114" y="56" width="92" height="98" rx="12" fill="var(--site-brand)" />
      <rect x="136" y="80" width="48" height="10" rx="5" fill="var(--site-accent)" />
      <rect x="136" y="100" width="48" height="10" rx="5" fill="var(--site-surface)" />
      <rect x="142" y="120" width="36" height="10" rx="2" fill="var(--site-surface)" fill-opacity="0.7" />`
  };

  return `${commonOpen}${shapes[svgType] || shapes['lamp-arc']}</svg>`;
}

/**
 * Filtra y ordena los productos del rubro activo según búsqueda, categoría y criterio elegido.
 *
 * Precondiciones:
 * - `state.rubroId` corresponde a un rubro válido.
 *
 * Postcondiciones:
 * - Devuelve un arreglo nuevo con los productos visibles sin mutar el catálogo original.
 */
function getFilteredProducts() {
  const rubro = getActiveRubro();
  const term = state.search.trim().toLowerCase();

  const filtered = rubro.products.filter((product) => {
    const matchesCategory = state.category === 'Todas' || product.category === state.category;
    if (!matchesCategory) return false;
    if (!term) return true;

    const searchable = [
      product.name,
      product.sku,
      product.category,
      product.shortDesc,
      product.longDesc,
      ...product.specs.map((s) => `${s.label} ${s.value}`)
    ]
      .join(' ')
      .toLowerCase();

    return searchable.includes(term);
  });

  const sorted = [...filtered];
  if (state.sort === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (state.sort === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (state.sort === 'name-asc') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'es-AR'));
  } else {
    sorted.sort((a, b) => a.featuredRank - b.featuredRank);
  }

  return sorted;
}

/**
 * Calcula los totales comerciales del pedido actual incluyendo umbral de envío bonificado.
 *
 * Precondiciones:
 * - `state.cart` mapea IDs de productos del rubro activo a cantidades enteras positivas.
 *
 * Postcondiciones:
 * - Devuelve `{ items, totalUnits, subtotal, shipping, isFreeShipping, missingForFree, progressPct, total }`.
 */
function computeOrderSummary() {
  const rubro = getActiveRubro();
  const items = [];
  let totalUnits = 0;
  let subtotal = 0;

  rubro.products.forEach((product) => {
    const qty = Number(state.cart[product.id]) || 0;
    if (qty > 0) {
      const lineTotal = qty * product.price;
      items.push({ product, qty, lineTotal });
      totalUnits += qty;
      subtotal += lineTotal;
    }
  });

  const isFreeShipping = subtotal >= rubro.freeShippingThreshold;
  const shipping = subtotal === 0 || isFreeShipping ? 0 : rubro.standardShippingCost;
  const missingForFree = Math.max(0, rubro.freeShippingThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / rubro.freeShippingThreshold) * 100));

  return {
    items,
    totalUnits,
    subtotal,
    shipping,
    isFreeShipping,
    missingForFree,
    progressPct,
    total: subtotal + shipping
  };
}

/**
 * Compone el mensaje estructurado para enviar el pedido por WhatsApp.
 *
 * Precondiciones:
 * - `summary` proviene de `computeOrderSummary()` con al menos un producto.
 *
 * Postcondiciones:
 * - Devuelve una cadena clara en español argentino con marca, código de pedido (si fue confirmado),
 *   detalle por ítem, envío, total y notas del cliente.
 */
function buildOrderWhatsAppMessage(summary) {
  const rubro = getActiveRubro();
  const lines = [
    `Hola equipo de ${rubro.brandName}, te comparto mi pedido armado desde la web:`
  ];

  if (state.lastConfirmedOrder && state.lastConfirmedOrder.code) {
    lines.push(`Referencia de pedido: ${state.lastConfirmedOrder.code}`);
  }

  lines.push('');
  summary.items.forEach(({ product, qty, lineTotal }) => {
    lines.push(`- ${qty} x ${product.name} (${product.sku}): ${formatArs(lineTotal)}`);
  });

  lines.push('');
  lines.push(`Subtotal: ${formatArs(summary.subtotal)}`);
  lines.push(`Envío: ${summary.isFreeShipping ? 'Bonificado' : formatArs(summary.shipping)}`);
  lines.push(`Total estimado: ${formatArs(summary.total)}`);

  if (state.customerName.trim()) {
    lines.push(`Nombre: ${state.customerName.trim()}`);
  }
  if (state.customerNote.trim()) {
    lines.push(`Aclaraciones / entrega: ${state.customerNote.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Aplica al DOM la identidad visual, textos y metadatos completos del rubro activo.
 *
 * Precondiciones:
 * - Existen los contenedores de cabecera, hero, controles y pie en el documento.
 *
 * Postcondiciones:
 * - Actualiza `data-theme`, `<title>`, marca, hero, indicadores, placeholders y enlace CTA de TALVEN.
 */
function renderRubroIdentity() {
  const rubro = getActiveRubro();
  const stage = document.getElementById('site-stage');
  if (stage) {
    stage.setAttribute('data-theme', rubro.theme);
  }

  document.title = `${rubro.brandName} — ${rubro.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  setText('store-brand-mark', rubro.brandMark);
  setText('store-brand-name', rubro.brandName);
  setText('store-brand-tagline', rubro.tagline);
  setText('hero-eyebrow', rubro.eyebrow);
  setText('hero-title', rubro.heroTitle);
  setText('hero-lead', rubro.heroLead);
  setText('stat-1-label', rubro.stat1Label);
  setText('stat-1-value', `${rubro.products.length} productos`);
  setText('stat-2-label', rubro.stat2Label);
  setText('stat-2-value', `Desde ${formatArs(rubro.freeShippingThreshold)}`);
  setText('stat-3-label', rubro.stat3Label);
  setText('stat-3-value', rubro.stat3Value);
  setText('order-panel-kicker', `${rubro.brandName} · Pedido online`);

  const searchInput = document.getElementById('catalog-search');
  if (searchInput) {
    searchInput.placeholder = rubro.searchPlaceholder;
    searchInput.value = state.search;
  }

  const clearBtn = document.getElementById('catalog-search-clear');
  if (clearBtn) {
    clearBtn.hidden = state.search.length === 0;
  }

  const nameInput = document.getElementById('customer-name');
  if (nameInput) nameInput.value = state.customerName;

  const noteInput = document.getElementById('customer-note');
  if (noteInput) {
    noteInput.placeholder = rubro.notePlaceholder;
    noteInput.value = state.customerNote;
  }

  const footerBrand = document.getElementById('store-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(rubro.brandName)}</strong> (${escapeHtml(
      rubro.rubroLabel
    )}) — Comercio ficticio de ejemplo. Cambiá el rubro desde la barra superior para ver cómo se adapta toda la identidad.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo de sitio comercial (${rubro.brandName} — ${rubro.rubroLabel}) y quiero una web así para mi negocio.`
      )
    );
  }
}

function renderCategories() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const rubro = getActiveRubro();
  const counts = { Todas: rubro.products.length };
  rubro.categories.forEach((cat) => {
    counts[cat] = rubro.products.filter((p) => p.category === cat).length;
  });

  const allCategories = ['Todas', ...rubro.categories];
  container.innerHTML = allCategories
    .map((cat) => {
      const active = state.category === cat;
      return `<button
        type="button"
        class="cat-pill ${active ? 'is-active' : ''}"
        data-category="${escapeHtml(cat)}"
        aria-pressed="${active ? 'true' : 'false'}"
      >
        <span>${escapeHtml(cat)}</span>
        <span class="cat-pill__count">${counts[cat] || 0}</span>
      </button>`;
    })
    .join('');
}

function renderProductGrid() {
  const grid = document.getElementById('product-grid');
  const meta = document.getElementById('results-meta');
  if (!grid) return;

  const rubro = getActiveRubro();
  const products = getFilteredProducts();

  if (meta) {
    meta.textContent = `Mostrando ${products.length} de ${rubro.products.length} productos`;
  }

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">No encontramos productos con esos filtros</h3>
        <p class="empty-state__text">Probá borrar la búsqueda o volver a ver todas las categorías de ${escapeHtml(
          rubro.brandName
        )}.</p>
        <button id="btn-reset-filters" class="site-btn site-btn--primary site-btn--sm" type="button" style="margin-top: 1rem">
          Ver todo el catálogo
        </button>
      </div>`;
    return;
  }

  grid.innerHTML = products
    .map((product) => {
      const inCartQty = state.cart[product.id] || 0;
      const addLabel = inCartQty > 0 ? `Sumar otro (${inCartQty})` : 'Agregar al pedido';

      return `
        <article class="product-card">
          <div class="product-card__visual" data-open-modal="${escapeHtml(product.id)}" role="button" tabindex="0" aria-label="Ver ficha de ${escapeHtml(
            product.name
          )}">
            ${renderProductSvg(product.svgType, product.name)}
            <span class="product-card__tag">${escapeHtml(product.tag)}</span>
          </div>

          <div class="product-card__body">
            <div class="product-card__meta">
              <span>${escapeHtml(product.category)}</span>
              <span>${escapeHtml(product.sku)}</span>
            </div>

            <h3 class="product-card__title">${escapeHtml(product.name)}</h3>
            <p class="product-card__desc">${escapeHtml(product.shortDesc)}</p>

            <div class="product-card__price-row">
              <span class="product-card__price">${formatArs(product.price)}</span>
              <span class="product-card__stock">Stock: ${product.stock} u.</span>
            </div>

            <div class="product-card__actions">
              <button
                type="button"
                class="site-btn site-btn--primary site-btn--sm"
                data-add-product="${escapeHtml(product.id)}"
                ${inCartQty >= product.stock ? 'disabled' : ''}
              >
                ${inCartQty >= product.stock ? 'Máximo en pedido' : addLabel}
              </button>
              <button
                type="button"
                class="site-btn site-btn--outline site-btn--sm"
                data-open-modal="${escapeHtml(product.id)}"
              >
                Ver ficha
              </button>
            </div>
          </div>
        </article>`;
    })
    .join('');
}

function renderOrderPanel() {
  const rubro = getActiveRubro();
  const summary = computeOrderSummary();

  const navCount = document.getElementById('nav-cart-count');
  const badge = document.getElementById('order-count-badge');
  if (navCount) navCount.textContent = String(summary.totalUnits);
  if (badge) badge.textContent = `${summary.totalUnits} u.`;

  const meterLabel = document.getElementById('shipping-meter-label');
  const meterPct = document.getElementById('shipping-meter-pct');
  const meterFill = document.getElementById('shipping-meter-fill');

  if (meterLabel && meterPct && meterFill) {
    if (summary.subtotal === 0) {
      meterLabel.textContent = `Sumá ${formatArs(rubro.freeShippingThreshold)} para envío bonificado`;
      meterPct.textContent = '0%';
      meterFill.style.width = '0%';
      meterFill.classList.remove('is-free');
    } else if (summary.isFreeShipping) {
      meterLabel.textContent = 'Tenés envío bonificado en este pedido';
      meterPct.textContent = '100%';
      meterFill.style.width = '100%';
      meterFill.classList.add('is-free');
    } else {
      meterLabel.textContent = `Te faltan ${formatArs(summary.missingForFree)} para envío bonificado`;
      meterPct.textContent = `${summary.progressPct}%`;
      meterFill.style.width = `${summary.progressPct}%`;
      meterFill.classList.remove('is-free');
    }
  }

  const confirmBanner = document.getElementById('order-confirm-banner');
  const confirmCode = document.getElementById('confirm-order-code');
  const confirmSummary = document.getElementById('confirm-order-summary');
  if (confirmBanner && confirmCode && confirmSummary) {
    if (state.lastConfirmedOrder) {
      confirmBanner.hidden = false;
      confirmCode.textContent = `Pedido #${state.lastConfirmedOrder.code}`;
      confirmSummary.textContent = `${state.lastConfirmedOrder.units} u. por ${formatArs(
        state.lastConfirmedOrder.total
      )} · Registrado el ${state.lastConfirmedOrder.timestamp}. Podés enviarlo ahora por WhatsApp o seguir editando.`;
    } else {
      confirmBanner.hidden = true;
    }
  }

  const itemsContainer = document.getElementById('order-items');
  if (itemsContainer) {
    if (summary.items.length === 0) {
      itemsContainer.innerHTML =
        '<div class="order-empty">Todavía no sumaste productos. Elegí cualquier ítem del catálogo para armar tu pedido.</div>';
    } else {
      itemsContainer.innerHTML = summary.items
        .map(
          ({ product, qty, lineTotal }) => `
          <div class="order-item">
            <div class="order-item__top">
              <div>
                <div class="order-item__name">${escapeHtml(product.name)}</div>
                <div class="order-item__sku">${escapeHtml(product.sku)} · ${formatArs(product.price)} c/u</div>
              </div>
              <button
                type="button"
                class="order-item__remove"
                data-remove-item="${escapeHtml(product.id)}"
                aria-label="Quitar ${escapeHtml(product.name)}"
              >
                Quitar
              </button>
            </div>

            <div class="order-item__bottom">
              <div class="qty-stepper" aria-label="Cantidad de ${escapeHtml(product.name)}">
                <button type="button" class="qty-stepper__btn" data-qty-dec="${escapeHtml(product.id)}" aria-label="Restar uno">-</button>
                <span class="qty-stepper__val">${qty}</span>
                <button
                  type="button"
                  class="qty-stepper__btn"
                  data-qty-inc="${escapeHtml(product.id)}"
                  ${qty >= product.stock ? 'disabled' : ''}
                  aria-label="Sumar uno"
                >+</button>
              </div>
              <span class="order-item__subtotal">${formatArs(lineTotal)}</span>
            </div>
          </div>`
        )
        .join('');
    }
  }

  const subtotalEl = document.getElementById('order-subtotal');
  const shippingEl = document.getElementById('order-shipping');
  const totalEl = document.getElementById('order-total');
  if (subtotalEl) subtotalEl.textContent = formatArs(summary.subtotal);
  if (shippingEl) {
    shippingEl.textContent =
      summary.subtotal === 0 ? '$ 0' : summary.isFreeShipping ? 'Bonificado' : formatArs(summary.shipping);
  }
  if (totalEl) totalEl.textContent = formatArs(summary.total);

  const isEmpty = summary.items.length === 0;
  const confirmBtn = document.getElementById('btn-confirm-order');
  const clearBtn = document.getElementById('btn-clear-order');
  const waLink = document.getElementById('btn-send-whatsapp');

  if (confirmBtn) confirmBtn.disabled = isEmpty;
  if (clearBtn) clearBtn.disabled = isEmpty;

  if (waLink) {
    if (isEmpty) {
      waLink.setAttribute('href', '#panel-pedido');
      waLink.setAttribute('aria-disabled', 'true');
      waLink.style.opacity = '0.45';
      waLink.style.pointerEvents = 'none';
    } else {
      waLink.setAttribute('href', buildWhatsAppUrl(buildOrderWhatsAppMessage(summary)));
      waLink.setAttribute('aria-disabled', 'false');
      waLink.style.opacity = '1';
      waLink.style.pointerEvents = 'auto';
    }
  }
}

function updateItemQuantity(productId, delta) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  if (!product) return;

  const current = Number(state.cart[productId]) || 0;
  const next = current + delta;

  if (next <= 0) {
    delete state.cart[productId];
  } else {
    state.cart[productId] = Math.min(next, product.stock);
  }

  state.lastConfirmedOrder = null;
  persistRubroState();
  renderProductGrid();
  renderOrderPanel();
}

function removeItem(productId) {
  delete state.cart[productId];
  state.lastConfirmedOrder = null;
  persistRubroState();
  renderProductGrid();
  renderOrderPanel();
}

/**
 * Confirma el pedido de prueba en pantalla y genera un número de referencia persistido.
 *
 * Precondiciones:
 * - El carrito del rubro activo contiene al menos un ítem.
 *
 * Postcondiciones:
 * - Almacena el resumen del pedido confirmado en `state.lastConfirmedOrder`, lo persiste
 *   y actualiza el banner de confirmación y el enlace de WhatsApp.
 */
function confirmTestOrder() {
  const summary = computeOrderSummary();
  if (summary.items.length === 0) return;

  const rubro = getActiveRubro();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  const now = new Date();
  const timestamp = now.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  state.lastConfirmedOrder = {
    code: `${rubro.orderPrefix}-${randomDigits}`,
    units: summary.totalUnits,
    total: summary.total,
    timestamp
  };

  persistRubroState();
  renderOrderPanel();
  showToast(`Pedido #${state.lastConfirmedOrder.code} confirmado en pantalla.`);
}

/**
 * Abre el modal accesible de ficha técnica para el producto indicado.
 *
 * Precondiciones:
 * - `productId` existe dentro del catálogo del rubro activo.
 *
 * Postcondiciones:
 * - Muestra el modal con ilustración SVG, especificaciones y selector de cantidad, moviendo foco al botón cerrar.
 */
function openProductModal(productId) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  if (!product) return;

  lastFocusedElement = document.activeElement;
  state.modalProductId = productId;
  state.modalQty = 1;

  const backdrop = document.getElementById('product-modal-backdrop');
  if (!backdrop) return;

  document.getElementById('modal-product-sku').textContent = `${product.category} · ${product.sku}`;
  document.getElementById('modal-product-title').textContent = product.name;
  document.getElementById('modal-product-preview').innerHTML = renderProductSvg(product.svgType, product.name);
  document.getElementById('modal-product-desc').textContent = product.longDesc;
  document.getElementById('modal-product-price').textContent = formatArs(product.price);
  document.getElementById('modal-qty-val').textContent = '1';

  document.getElementById('modal-product-specs').innerHTML = product.specs
    .map(
      (spec) => `
      <div class="modal-specs__row">
        <span class="modal-specs__k">${escapeHtml(spec.label)}</span>
        <span class="modal-specs__v">${escapeHtml(spec.value)}</span>
      </div>`
    )
    .join('');

  backdrop.hidden = false;
  document.getElementById('modal-close-btn')?.focus();
}

function closeProductModal() {
  const backdrop = document.getElementById('product-modal-backdrop');
  if (backdrop) backdrop.hidden = true;
  state.modalProductId = null;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

/**
 * Cambia integralmente el rubro activo del sitio comercial simulado.
 *
 * Precondiciones:
 * - `nextRubroId` es una clave válida de `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza tema visual, reinicia filtros de búsqueda/categoría, carga el carrito del rubro destino
 *   y vuelve a renderizar toda la interfaz.
 */
function switchRubro(nextRubroId, notify = true) {
  if (!RUBRO_CATALOGS[nextRubroId]) return;

  closeProductModal();
  state.rubroId = nextRubroId;
  state.search = '';
  state.category = 'Todas';
  state.sort = 'featured';

  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });
  loadRubroState(nextRubroId);

  const selectEl = document.getElementById('rubro-select');
  if (selectEl) selectEl.value = nextRubroId;

  const sortEl = document.getElementById('catalog-sort');
  if (sortEl) sortEl.value = 'featured';

  renderRubroIdentity();
  renderCategories();
  renderProductGrid();
  renderOrderPanel();

  if (notify) {
    const rubro = getActiveRubro();
    showToast(`Rubro activo: ${rubro.brandName} (${rubro.rubroLabel})`);
  }
}

function bindEvents() {
  document.getElementById('rubro-select')?.addEventListener('change', (event) => {
    switchRubro(event.target.value, true);
  });

  const searchInput = document.getElementById('catalog-search');
  const clearSearchBtn = document.getElementById('catalog-search-clear');

  searchInput?.addEventListener('input', (event) => {
    state.search = event.target.value;
    if (clearSearchBtn) clearSearchBtn.hidden = state.search.length === 0;
    renderProductGrid();
  });

  clearSearchBtn?.addEventListener('click', () => {
    state.search = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    clearSearchBtn.hidden = true;
    renderProductGrid();
  });

  document.getElementById('catalog-sort')?.addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderProductGrid();
  });

  document.getElementById('category-filters')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.getAttribute('data-category') || 'Todas';
    renderCategories();
    renderProductGrid();
  });

  document.getElementById('product-grid')?.addEventListener('click', (event) => {
    const resetBtn = event.target.closest('#btn-reset-filters');
    if (resetBtn) {
      state.search = '';
      state.category = 'Todas';
      if (searchInput) searchInput.value = '';
      if (clearSearchBtn) clearSearchBtn.hidden = true;
      renderCategories();
      renderProductGrid();
      return;
    }

    const addBtn = event.target.closest('[data-add-product]');
    if (addBtn) {
      const id = addBtn.getAttribute('data-add-product');
      updateItemQuantity(id, 1);
      showToast('Producto sumado a tu pedido.');
      return;
    }

    const modalTrigger = event.target.closest('[data-open-modal]');
    if (modalTrigger) {
      openProductModal(modalTrigger.getAttribute('data-open-modal'));
    }
  });

  document.getElementById('product-grid')?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const modalTrigger = event.target.closest('.product-card__visual[data-open-modal]');
    if (!modalTrigger) return;
    event.preventDefault();
    openProductModal(modalTrigger.getAttribute('data-open-modal'));
  });

  document.getElementById('order-items')?.addEventListener('click', (event) => {
    const decBtn = event.target.closest('[data-qty-dec]');
    if (decBtn) {
      updateItemQuantity(decBtn.getAttribute('data-qty-dec'), -1);
      return;
    }

    const incBtn = event.target.closest('[data-qty-inc]');
    if (incBtn) {
      updateItemQuantity(incBtn.getAttribute('data-qty-inc'), 1);
      return;
    }

    const removeBtn = event.target.closest('[data-remove-item]');
    if (removeBtn) {
      removeItem(removeBtn.getAttribute('data-remove-item'));
    }
  });

  document.getElementById('customer-name')?.addEventListener('input', (event) => {
    state.customerName = event.target.value;
    persistRubroState();
    renderOrderPanel();
  });

  document.getElementById('customer-note')?.addEventListener('input', (event) => {
    state.customerNote = event.target.value;
    persistRubroState();
    renderOrderPanel();
  });

  document.getElementById('btn-confirm-order')?.addEventListener('click', confirmTestOrder);

  document.getElementById('btn-clear-order')?.addEventListener('click', () => {
    state.cart = {};
    state.lastConfirmedOrder = null;
    persistRubroState();
    renderProductGrid();
    renderOrderPanel();
    showToast('Pedido vaciado.');
  });

  document.getElementById('modal-close-btn')?.addEventListener('click', closeProductModal);
  document.getElementById('product-modal-backdrop')?.addEventListener('click', (event) => {
    if (event.target.id === 'product-modal-backdrop') {
      closeProductModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.modalProductId) {
      closeProductModal();
    }
  });

  document.getElementById('modal-qty-dec')?.addEventListener('click', () => {
    state.modalQty = Math.max(1, state.modalQty - 1);
    document.getElementById('modal-qty-val').textContent = String(state.modalQty);
  });

  document.getElementById('modal-qty-inc')?.addEventListener('click', () => {
    const rubro = getActiveRubro();
    const product = rubro.products.find((p) => p.id === state.modalProductId);
    if (!product) return;
    state.modalQty = Math.min(product.stock, state.modalQty + 1);
    document.getElementById('modal-qty-val').textContent = String(state.modalQty);
  });

  document.getElementById('modal-add-btn')?.addEventListener('click', () => {
    if (!state.modalProductId) return;
    updateItemQuantity(state.modalProductId, state.modalQty);
    closeProductModal();
    showToast('Producto agregado a tu pedido.');
  });
}

function init() {
  hydrateStaticWhatsAppLinks(document);

  const params = new URLSearchParams(window.location.search);
  const queryRubro = params.get('rubro');
  const savedActive = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    queryRubro && RUBRO_CATALOGS[queryRubro]
      ? queryRubro
      : savedActive && RUBRO_CATALOGS[savedActive.rubroId]
        ? savedActive.rubroId
        : DEFAULT_RUBRO_ID;

  bindEvents();
  switchRubro(initialRubro, false);
}

init();
