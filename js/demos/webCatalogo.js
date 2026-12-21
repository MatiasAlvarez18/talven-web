/**
 * Controlador de la tienda comercial adaptable por rubro (Demo Web 01 — TALVEN).
 * Gestiona cuatro formatos comerciales distintos, búsqueda, modal de producto,
 * carrito off-canvas persistido por rubro y envío de pedido por WhatsApp.
 */

import { loadDemoState, saveDemoState } from './storage.js';
import { escapeHtml, showToast, animateNumber } from './ui.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_catalogo_rubro_v3_';
const ACTIVE_RUBRO_KEY = 'web_catalogo_active_rubro_v3';
const DEFAULT_RUBRO_ID = 'hogar';

export const RUBRO_CATALOGS = Object.freeze({
  hogar: {
    id: 'hogar',
    theme: 'hogar',
    layoutMode: 'gallery',
    orderPrefix: 'CS',
    brandMark: 'CS',
    brandName: 'Casa Sur',
    rubroLabel: 'Hogar y Mobiliario',
    tagline: 'Hogar y Mobiliario · Palermo, CABA',
    kicker: 'Colección Permanente · Taller y Mobiliario',
    heroTitle: 'Objetos nobles y mobiliario pensado para habitar con calma.',
    heroLead:
      'Piezas en madera maciza, cerámica de taller, iluminación cálida y textiles de telar nacional. Armá tu pedido y confirmalo directo por WhatsApp.',
    heroCtaPrimary: 'Explorar colección',
    heroImage: '../assets/images/demos/cat-hogar-hero.jpg',
    heroImageAlt: 'Ambiente editorial de Casa Sur con mobiliario en madera maciza, textiles crudos e iluminación cálida',
    heroCaption: 'Showroom Palermo · Entregas coordinadas en 48 h',
    highlights: ['Envío bonificado desde $ 260.000', 'Despacho en 48 h a todo el país', 'Showroom en Palermo'],
    searchPlaceholder: 'Buscar lámpara, roble, cerámica...',
    notePlaceholder: 'Ej: Retiro por showroom Palermo o envío a Caballito después de las 15 h.',
    freeShippingThreshold: 260000,
    standardShippingCost: 16500,
    categories: ['Iluminación', 'Mobiliario', 'Cerámica', 'Escritorio', 'Textiles'],
    weeklySpotlight: null,
    products: [
      {
        id: 'cs-ilu-01',
        sku: 'CS-ILU-01',
        name: 'Lámpara de Mesa Arco Terracota',
        category: 'Iluminación',
        price: 148500,
        stock: 9,
        featuredRank: 1,
        tag: 'Pieza insignia',
        specBadge: 'LED 2700K · Acero mate',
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
        image: '../assets/images/demos/prod-hogar-lampara.jpg',
        imagePos: 'center center'
      },
      {
        id: 'cs-mob-04',
        sku: 'CS-MOB-04',
        name: 'Mesa Auxiliar Trama Roble',
        category: 'Mobiliario',
        price: 264000,
        stock: 5,
        featuredRank: 2,
        tag: 'Madera maciza',
        specBadge: 'Roble 28 mm · Hidrolaca',
        shortDesc: 'Mesa baja de apoyo con tapa en roble hidrolaqueado y estructura liviana de líneas limpias.',
        longDesc:
          'Pieza versátil para livings o salas de lectura. La tapa conserva la veta natural protegida con laca poliuretánica mate de alta resistencia.',
        specs: [
          { label: 'Dimensiones', value: '55 x 55 x 48 cm' },
          { label: 'Materiales', value: 'Roble macizo 28 mm y estructura reforzada' },
          { label: 'Terminación', value: 'Hidrolaca mate natural' },
          { label: 'Peso aprox.', value: '11,4 kg (se entrega armada)' },
          { label: 'Garantía', value: '24 meses estructural' }
        ],
        image: '../assets/images/demos/prod-hogar-mesa.jpg',
        imagePos: 'center center'
      },
      {
        id: 'cs-cer-03',
        sku: 'CS-CER-03',
        name: 'Set Vasija y Cuenco Gres Torneado',
        category: 'Cerámica',
        price: 74500,
        stock: 11,
        featuredRank: 3,
        tag: 'Taller local',
        specBadge: 'Gres alta temp. · Esmalte arena',
        shortDesc: 'Dúo de cerámica torneada a mano en gres de alta temperatura con esmalte mineral mate.',
        longDesc:
          'Cada pieza se tornea y hornea a 1240 grados en un taller de San Telmo. Su textura orgánica mate realza arreglos secos o mesas diarias.',
        specs: [
          { label: 'Incluye', value: '1 vasija 22 cm + 1 cuenco 16 cm' },
          { label: 'Material', value: 'Arcilla gres de alta temperatura' },
          { label: 'Esmalte', value: 'Arena satinado impermeable interno' },
          { label: 'Cuidados', value: 'Apto agua y lavado suave a mano' },
          { label: 'Despacho', value: '24 h hábiles con embalaje protegido' }
        ],
        image: '../assets/images/demos/prod-hogar-ceramica.jpg',
        imagePos: 'center center'
      },
      {
        id: 'cs-esc-07',
        sku: 'CS-ESC-07',
        name: 'Set Organizador de Escritorio Cuero y Chapa',
        category: 'Escritorio',
        price: 68900,
        stock: 14,
        featuredRank: 4,
        tag: 'Más elegido',
        specBadge: 'Chapa cal. 18 · Cuero suela',
        shortDesc: 'Bandeja modular y portalápices para ordenar el escritorio diario con base en cuero vacuno.',
        longDesc:
          'Resuelve el orden sobre la mesa de trabajo sin ruido visual. El plegado en chapa calibre 18 evita deformaciones y la base cuida la madera.',
        specs: [
          { label: 'Dimensiones', value: '32 x 23 x 4 cm' },
          { label: 'Materiales', value: 'Chapa microtexturada y cuero suela' },
          { label: 'Capacidad', value: 'Hojas A4, agenda y accesorios' },
          { label: 'Terminación', value: 'Pintura epoxi arena y nogal' },
          { label: 'Despacho', value: 'Inmediato (24 h hábiles)' }
        ],
        image: '../assets/images/demos/prod-hogar-escritorio.jpg',
        imagePos: 'center center'
      },
      {
        id: 'cs-mob-08',
        sku: 'CS-MOB-08',
        name: 'Living Modular Petiribí y Lino Crudo',
        category: 'Mobiliario',
        price: 385000,
        stock: 4,
        featuredRank: 5,
        tag: 'Carpintería',
        specBadge: 'Petiribí · Fundas lavables',
        shortDesc: 'Banco y módulo bajo de estar realizado en madera maciza de petiribí con almohadón en lino.',
        longDesc:
          'Trabajado en taller propio con madera estacionada de petiribí y ensambles a caja. Sus fundas desmontables en lino lavado facilitan el cuidado.',
        specs: [
          { label: 'Dimensiones', value: '140 x 48 x 45 cm' },
          { label: 'Materiales', value: 'Madera maciza de petiribí y lino 100%' },
          { label: 'Terminación', value: 'Aceite de cera dura mate' },
          { label: 'Entrega', value: 'Coordinada en 72 h en CABA y GBA' },
          { label: 'Garantía', value: '24 meses por defectos estructurales' }
        ],
        image: '../assets/images/demos/cat-hogar-hero.jpg',
        imagePos: 'center 60%'
      },
      {
        id: 'cs-tex-09',
        sku: 'CS-TEX-09',
        name: 'Manta Tejida Algodón Crudo 140x200',
        category: 'Textiles',
        price: 89000,
        stock: 8,
        featuredRank: 6,
        tag: 'Telar nacional',
        specBadge: 'Algodón 480 g/m2',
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
        image: '../assets/images/demos/prod-hogar-textil.jpg',
        imagePos: 'center center'
      }
    ]
  },

  indumentaria: {
    id: 'indumentaria',
    theme: 'indumentaria',
    layoutMode: 'lookbook',
    orderPrefix: 'AB',
    brandMark: 'AB',
    brandName: 'Atelier Bruma',
    rubroLabel: 'Indumentaria Urbana',
    tagline: 'Colección Atemporal · Buenos Aires',
    kicker: 'Cápsula Otoño / Invierno · Series Cortas',
    heroTitle: 'Moldería limpia y géneros nobles para todos los días.',
    heroLead:
      'Prendas esenciales confeccionadas en series cortas en Buenos Aires. Elegí tus piezas del lookbook y cerrá tu pedido sin fricción.',
    heroCtaPrimary: 'Ver lookbook',
    heroImage: '../assets/images/demos/cat-indumentaria-hero.jpg',
    heroImageAlt: 'Editorial de indumentaria urbana minimalista de Atelier Bruma en tonos neutros',
    heroCaption: '',
    highlights: ['Cambios sin costo por 30 días', 'Envío gratis desde $ 180.000', 'Estudio en Chacarita'],
    searchPlaceholder: 'Buscar abrigo, sweater, camisa...',
    notePlaceholder: 'Ej: Talle M en camisas y 42 en pantalón. Retiro por estudio Chacarita.',
    freeShippingThreshold: 180000,
    standardShippingCost: 9800,
    categories: ['Abrigos', 'Tejidos', 'Camisas', 'Pantalones', 'Accesorios'],
    weeklySpotlight: null,
    products: [
      {
        id: 'ab-abr-01',
        sku: 'AB-ABR-01',
        name: 'Sobrecamisa Sarga Grafito',
        category: 'Abrigos',
        price: 118000,
        stock: 8,
        featuredRank: 1,
        tag: 'Más pedida',
        specBadge: 'Sarga 340 g/m2',
        shortDesc: 'Corte recto con bolsillos plaqué frontales y botones de corozo mate.',
        longDesc:
          'Confeccionada en sarga pesada de algodón 100% con lavado enzimático suave. Funciona como abrigo liviano de entretiempo o capa principal.',
        specs: [
          { label: 'Género', value: 'Sarga de algodón peinado 340 g/m2' },
          { label: 'Talles', value: 'S / M / L / XL (calce relajado)' },
          { label: 'Color', value: 'Grafito lavado' },
          { label: 'Detalles', value: 'Botones de corozo y costura francesa' },
          { label: 'Confección', value: 'Taller propio en Buenos Aires' }
        ],
        image: '../assets/images/demos/prod-indumentaria-abrigo.jpg',
        imagePos: 'center top'
      },
      {
        id: 'ab-tej-01',
        sku: 'AB-TEJ-01',
        name: 'Sweater Punto Inglés Merino',
        category: 'Tejidos',
        price: 112000,
        stock: 9,
        featuredRank: 2,
        tag: 'Nuevo',
        specBadge: 'Lana merino patagónica',
        shortDesc: 'Tejido de galga media con hombro caído, cuello redondo limpio y puños acanalados.',
        longDesc:
          'Hilado en lana merino suave que regula temperatura sin picar. Mantiene estructura impecable temporada tras temporada.',
        specs: [
          { label: 'Composición', value: '80% lana merino / 20% poliamida' },
          { label: 'Talles', value: 'S / M / L / XL' },
          { label: 'Color', value: 'Avena melange' },
          { label: 'Cuidados', value: 'Lavado a mano en agua fría' },
          { label: 'Origen', value: 'Tejeduría Mar del Plata, Argentina' }
        ],
        image: '../assets/images/demos/prod-indumentaria-sweater.jpg',
        imagePos: 'center center'
      },
      {
        id: 'ab-cam-02',
        sku: 'AB-CAM-02',
        name: 'Camisa Popelín Relajada',
        category: 'Camisas',
        price: 76500,
        stock: 15,
        featuredRank: 3,
        tag: 'Esencial',
        specBadge: 'Popelín 100% algodón',
        shortDesc: 'Cuello clásico limpio, cartera oculta y caída arquitectónica en algodón de fibra larga.',
        longDesc:
          'Básico urbano de algodón mercerizado que conserva frescura y nitidez durante toda la jornada laboral o salida nocturna.',
        specs: [
          { label: 'Género', value: 'Popelín 100% algodón mercerizado' },
          { label: 'Talles', value: 'XS / S / M / L / XL' },
          { label: 'Color', value: 'Blanco óptico mate' },
          { label: 'Calce', value: 'Holgado con tabla central en espalda' },
          { label: 'Despacho', value: '24 h hábiles' }
        ],
        image: '../assets/images/demos/prod-indumentaria-camisa.jpg',
        imagePos: 'center top'
      },
      {
        id: 'ab-pan-03',
        sku: 'AB-PAN-03',
        name: 'Pantalón Pinzado Gabardina',
        category: 'Pantalones',
        price: 98000,
        stock: 11,
        featuredRank: 4,
        tag: 'Destacado',
        specBadge: 'Gabardina 98/2',
        shortDesc: 'Tiro medio-alto con doble pinza frontal y pierna cónica limpia hasta el tobillo.',
        longDesc:
          'Gabardina compacta de algodón con mínimo porcentaje de elastano para acompañar el movimiento diario sin ceder en rodillas.',
        specs: [
          { label: 'Género', value: 'Gabardina 98% algodón / 2% elastano' },
          { label: 'Talles', value: '38 / 40 / 42 / 44 / 46' },
          { label: 'Color', value: 'Negro profundo' },
          { label: 'Bolsillos', value: '2 laterales diagonales + 2 ojal traseros' },
          { label: 'Cambios', value: 'Cambio de talle sin cargo en 30 días' }
        ],
        image: '../assets/images/demos/prod-indumentaria-pantalon.jpg',
        imagePos: 'center center'
      },
      {
        id: 'ab-abr-04',
        sku: 'AB-ABR-04',
        name: 'Tapado Largo Paño Gris',
        category: 'Abrigos',
        price: 229000,
        stock: 4,
        featuredRank: 5,
        tag: 'Serie limitada',
        specBadge: 'Paño lana virgen',
        shortDesc: 'Solapa limpia, hombro levemente caído y forrería completa en viscosa respirable.',
        longDesc:
          'Sastrería urbana pensada para usar sobre tejidos gruesos sin perder estructura. Incluye bolsillo interno ojalado y abertura trasera.',
        specs: [
          { label: 'Género', value: 'Paño 70% lana virgen / 30% poliamida' },
          { label: 'Forrería', value: '100% viscosa tono pizarra' },
          { label: 'Talles', value: '1 (S-M) y 2 (L-XL)' },
          { label: 'Largo total', value: '106 cm desde hombro' },
          { label: 'Cuidados', value: 'Limpieza a seco recomendada' }
        ],
        image: '../assets/images/demos/cat-indumentaria-hero.jpg',
        imagePos: 'center 25%'
      },
      {
        id: 'ab-acc-05',
        sku: 'AB-ACC-05',
        name: 'Tote Bag Lona Encerada',
        category: 'Accesorios',
        price: 54000,
        stock: 13,
        featuredRank: 6,
        tag: 'Uso diario',
        specBadge: 'Lona 16 oz repelente',
        shortDesc: 'Bolso estructurado con funda interna acolchada para notebook 16" y correas reforzadas.',
        longDesc:
          'Lona de algodón pesada con tratamiento repelente al agua, base doble y bolsillo interior con cierre para llaves y billetera.',
        specs: [
          { label: 'Dimensiones', value: '41 x 34 x 13 cm' },
          { label: 'Material', value: 'Lona de algodón 16 oz encerada' },
          { label: 'Capacidad', value: 'Notebook hasta 16" + carpetas A4' },
          { label: 'Color', value: 'Carbón con interior gris' },
          { label: 'Origen', value: 'Marroquinería local CABA' }
        ],
        image: '../assets/images/demos/prod-indumentaria-accesorio.jpg',
        imagePos: 'center center'
      },
      {
        id: 'ab-cam-06',
        sku: 'AB-CAM-06',
        name: 'Camisa Lino Mezcla Arena',
        category: 'Camisas',
        price: 84000,
        stock: 9,
        featuredRank: 7,
        tag: 'Lino europeo',
        specBadge: '55% Lino / 45% Algodón',
        shortDesc: 'Textura slub natural con caída relajada y botones de nácar humo.',
        longDesc:
          'Su mezcla equilibrada de lino y algodón reduce el arrugado excesivo manteniendo frescura y silueta prolija todo el día.',
        specs: [
          { label: 'Género', value: '55% lino europeo / 45% algodón' },
          { label: 'Talles', value: 'S / M / L / XL' },
          { label: 'Color', value: 'Arena mineral' },
          { label: 'Botones', value: 'Nácar natural tono humo' },
          { label: 'Lavado', value: 'Pre-lavada (no encoge)' }
        ],
        image: '../assets/images/demos/prod-indumentaria-camisa.jpg',
        imagePos: 'center 70%'
      },
      {
        id: 'ab-pan-07',
        sku: 'AB-PAN-07',
        name: 'Pantalón Wide Leg Denim Crudo',
        category: 'Pantalones',
        price: 104500,
        stock: 7,
        featuredRank: 8,
        tag: 'Denim 13 oz',
        specBadge: 'Algodón crudo 13 oz',
        shortDesc: 'Pierna ancha recta en denim sin teñir con costuras al tono y avíos níquel mate.',
        longDesc:
          'Tejido rígido de 13 onzas que se adapta gradualmente al cuerpo conservando motas naturales de la fibra de algodón.',
        specs: [
          { label: 'Género', value: 'Denim 100% algodón crudo 13 oz' },
          { label: 'Talles', value: '36 / 38 / 40 / 42 / 44' },
          { label: 'Color', value: 'Crudo natural sin blanquear' },
          { label: 'Avíos', value: 'Cierre metálico YKK níquel mate' },
          { label: 'Despacho', value: '24 a 48 h hábiles' }
        ],
        image: '../assets/images/demos/prod-indumentaria-pantalon.jpg',
        imagePos: 'center 80%'
      }
    ]
  },

  gastronomia: {
    id: 'gastronomia',
    theme: 'gastronomia',
    layoutMode: 'menu',
    orderPrefix: 'AM',
    brandMark: 'AM',
    brandName: 'Almacén del Molino',
    rubroLabel: 'Gastronomía y Café',
    tagline: 'Tostadero, Masa Madre y Despensa · CABA',
    kicker: 'Hornada diaria desde las 7 h · Envíos en el día',
    heroTitle: 'Café de especialidad, masa madre y despensa de pequeños productores.',
    heroLead:
      'Elegí directo de nuestra carta diaria de tueste, panadería y frascos. Retirá por el local o recibilo hoy en CABA.',
    heroCtaPrimary: 'Ir a la carta',
    heroImage: '../assets/images/demos/cat-gastronomia-hero.jpg',
    heroImageAlt: 'Mesa gastronómica de Almacén del Molino con café de especialidad y panificación artesanal',
    heroCaption: '',
    highlights: ['Entregas en el día en CABA', 'Envío gratis desde $ 65.000', 'Molienda a pedido'],
    searchPlaceholder: 'Buscar café, masa madre, oliva...',
    notePlaceholder: 'Ej: Molido para filtro V60 o prensa francesa. Entregar entre 10 y 13 h.',
    freeShippingThreshold: 65000,
    standardShippingCost: 4900,
    categories: ['Café de Especialidad', 'Panadería', 'Pastelería', 'Despensa', 'Combos'],
    weeklySpotlight: {
      productId: 'am-cmb-01',
      kicker: 'Sugerencia de la semana · Stock diario limitado',
      title: 'Box Desayuno del Molino para Dos',
      desc: 'Café recién tostado de Colombia (250 g con molienda a elección), hogaza de masa madre, laminados de manteca y dulce artesanal.',
      ctaLabel: 'Sumar box'
    },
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
        specBadge: 'Lavado · 1750 msnm · Notas panela y cacao',
        shortDesc: 'Lote lavado de altura con notas a panela, mandarina madura y cacao suave. En grano o molido a pedido.',
        longDesc:
          'Cosecha reciente de pequeños productores de Huila. Tueste medio claro en tandas chicas con válvula desgasificadora. Podés pedirlo en grano o molido a medida.',
        specs: [
          { label: 'Peso neto', value: '250 g (bolsa con válvula y cierre)' },
          { label: 'Varietal', value: 'Caturra y Castillo · Proceso Lavado' },
          { label: 'Perfil de taza', value: 'Panela, cítrico dulce y chocolate' },
          { label: 'Molienda', value: 'En grano, espresso, moka o filtro' },
          { label: 'Fecha de tueste', value: 'Menos de 5 días al despacho' }
        ],
        image: '../assets/images/demos/prod-gastronomia-cafe.jpg',
        imagePos: 'center center'
      },
      {
        id: 'am-pan-02',
        sku: 'AM-PAN-02',
        name: 'Hogaza de Masa Madre 900 g',
        category: 'Panadería',
        price: 8400,
        stock: 18,
        featuredRank: 2,
        tag: 'Horneado hoy',
        specBadge: 'Harina orgánica · 24 h fermentación fría',
        shortDesc: 'Pan de campo con corteza crocante, miga húmeda y fermento natural sin levadura comercial.',
        longDesc:
          'Elaborada con harina orgánica molida a la piedra, agua filtrada y sal marina. Sin levadura comercial ni conservantes; se mantiene fresca 3 a 4 días.',
        specs: [
          { label: 'Peso aprox.', value: '900 g (entera o rebanada)' },
          { label: 'Fermentación', value: '24 horas con fermento natural' },
          { label: 'Harinas', value: '80% trigo orgánico / 20% integral' },
          { label: 'Conservación', value: 'Bolsa de lienzo o freezer en rodajas' },
          { label: 'Disponibilidad', value: 'Retiro y envío diario desde 9 h' }
        ],
        image: '../assets/images/demos/prod-gastronomia-pan.jpg',
        imagePos: 'center center'
      },
      {
        id: 'am-pas-05',
        sku: 'AM-PAS-05',
        name: 'Caja x6 Laminados y Viennoiserie',
        category: 'Pastelería',
        price: 15800,
        stock: 14,
        featuredRank: 3,
        tag: '100% Manteca',
        specBadge: 'Hojaldre 18 h · Croissants y pain au chocolat',
        shortDesc: 'Selección horneada a las 7 h con croissants de manteca, pain au chocolat y roll de cardamomo.',
        longDesc:
          'Laminado artesanal con manteca de primera calidad y reposo de 18 horas en frío para lograr capas aireadas y crujientes.',
        specs: [
          { label: 'Presentación', value: 'Caja kraft x 6 piezas surtidas' },
          { label: 'Ingrediente clave', value: '100% manteca (sin margarina)' },
          { label: 'Horneado', value: 'Cada mañana a las 7 h' },
          { label: 'Consumo ideal', value: 'Dentro de las 24 h o tibias al horno' },
          { label: 'Alérgenos', value: 'Trigo, lácteos y huevo' }
        ],
        image: '../assets/images/demos/prod-gastronomia-pasteleria.jpg',
        imagePos: 'center center'
      },
      {
        id: 'am-des-04',
        sku: 'AM-DES-04',
        name: 'Aceite de Oliva Extra Virgen 500 ml',
        category: 'Despensa',
        price: 18900,
        stock: 15,
        featuredRank: 4,
        tag: 'Cosecha temprana',
        specBadge: 'Acidez < 0,25% · Maipú, Mendoza',
        shortDesc: 'Varietal Arauco y Arbequina de primera prensada en frío con notas herbáceas frescas.',
        longDesc:
          'Producido en Maipú, Mendoza, y envasado en botella oscura para preservar polifenoles y aromas frescos. Ideal para pan de campo y terminación de platos.',
        specs: [
          { label: 'Contenido', value: 'Botella vidrio oscuro 500 ml' },
          { label: 'Acidez libre', value: 'Menor a 0,25%' },
          { label: 'Origen', value: 'Maipú, Mendoza, Argentina' },
          { label: 'Extracción', value: 'Prensado en frío mecánico' },
          { label: 'Maridaje', value: 'Panificados, vegetales y quesos' }
        ],
        image: '../assets/images/demos/prod-gastronomia-aceite.jpg',
        imagePos: 'center center'
      },
      {
        id: 'am-des-07',
        sku: 'AM-DES-07',
        name: 'Trío de Despensa: Miel, Dulce y Conserva',
        category: 'Despensa',
        price: 24900,
        stock: 16,
        featuredRank: 5,
        tag: 'Productores locales',
        specBadge: '3 frascos de vidrio · Sin TACC',
        shortDesc: 'Miel cruda de pradera, dulce de leche en paila de cobre y mermelada de frutos patagónicos.',
        longDesc:
          'Selección de frascos artesanales sin conservantes elaborados en pequeños lotes por productores de Lobos y Río Negro.',
        specs: [
          { label: 'Incluye', value: 'Miel 350 g + DDL 450 g + Mermelada 300 g' },
          { label: 'Libre de gluten', value: 'Sin TACC certificado' },
          { label: 'Envases', value: 'Frascos de vidrio reutilizables' },
          { label: 'Origen', value: 'Buenos Aires y Patagonia' },
          { label: 'Vencimiento', value: '90 días cerrado en lugar fresco' }
        ],
        image: '../assets/images/demos/prod-gastronomia-despensa.jpg',
        imagePos: 'center center'
      },
      {
        id: 'am-cmb-01',
        sku: 'AM-CMB-01',
        name: 'Box Desayuno del Molino para Dos',
        category: 'Combos',
        price: 42500,
        stock: 9,
        featuredRank: 6,
        tag: 'Para regalar',
        specBadge: 'Café 250 g + Hogaza + 4 laminados + DDL',
        shortDesc: 'Caja curada lista para resolver el fin de semana o enviar como regalo con tarjeta dedicatoria.',
        longDesc:
          'Nuestra caja curada lista para resolver el fin de semana o enviar como regalo corporativo con tarjeta dedicatoria impresa sin cargo.',
        specs: [
          { label: 'Incluye', value: 'Café 250 g + Hogaza + 4 laminados + DDL' },
          { label: 'Porciones', value: 'Abundante para 2 a 3 personas' },
          { label: 'Presentación', value: 'Caja rígida con tarjeta personalizable' },
          { label: 'Molienda café', value: 'A elección en las notas del pedido' },
          { label: 'Entrega', value: 'Programable en franja de 2 horas' }
        ],
        image: '../assets/images/demos/cat-gastronomia-hero.jpg',
        imagePos: 'center 55%'
      }
    ]
  },

  tecnologia: {
    id: 'tecnologia',
    theme: 'tecnologia',
    layoutMode: 'hardware',
    orderPrefix: 'NA',
    brandMark: 'NA',
    brandName: 'Núcleo Audio & Setup',
    rubroLabel: 'Tecnología y Accesorios',
    tagline: 'Hardware de Estudio · Garantía Oficial AR',
    kicker: 'Hardware Calibrado · Serie Estudio',
    heroTitle: 'Audio preciso y periféricos sobrios para tu escritorio.',
    heroLead:
      'Equipamiento calibrado para edición, desarrollo y home office exigente. Revisá especificaciones reales y cerrá tu setup con asesoramiento directo.',
    heroCtaPrimary: 'Explorar equipamiento',
    heroImage: '../assets/images/demos/cat-tecnologia-hero.jpg',
    heroImageAlt: 'Escritorio oscuro de estudio de Núcleo Audio & Setup con equipamiento de audio y periféricos',
    heroCaption: 'Stock local CABA · Factura A/B y soporte técnico directo',
    highlights: ['Garantía oficial 12 meses AR', 'Envío asegurado gratis > $ 220.000', 'Factura A y B inmediata'],
    searchPlaceholder: 'Buscar ANC, teclado 75%, mouse...',
    notePlaceholder: 'Ej: Factura A con CUIT o preferencia de switch táctil/lineal.',
    freeShippingThreshold: 220000,
    standardShippingCost: 12500,
    categories: ['Audio', 'Teclados', 'Periféricos', 'Escritorio'],
    weeklySpotlight: null,
    products: [
      {
        id: 'na-aud-01',
        sku: 'NA-AUD-01',
        name: 'Auriculares Over-Ear ANC Studio One',
        category: 'Audio',
        price: 189000,
        stock: 10,
        featuredRank: 1,
        tag: 'Flagship',
        specBadge: 'ANC 42 dB · 55 h · USB-C',
        shortDesc: 'Cancelación activa híbrida, conexión multipunto Bluetooth 5.3 y entrada USB-C lossless.',
        longDesc:
          'Drivers dinámicos de 40 mm calibrados con respuesta equilibrada para mezcla liviana, videollamadas largas y viajes. Almohadillas viscoelásticas reemplazables.',
        specs: [
          { label: 'Autonomía', value: 'Hasta 55 h (40 h con ANC activo)' },
          { label: 'Conectividad', value: 'BT 5.3 Multipunto + 3.5 mm + USB-C' },
          { label: 'Micrófonos', value: '4 mics con reducción de ruido' },
          { label: 'Peso', value: '262 g con estuche rígido' },
          { label: 'Garantía', value: '12 meses oficial en Argentina' }
        ],
        image: '../assets/images/demos/prod-tecnologia-audio.jpg',
        imagePos: 'center center'
      },
      {
        id: 'na-tec-02',
        sku: 'NA-TEC-02',
        name: 'Teclado Mecánico 75% Aluminio CNC',
        category: 'Teclados',
        price: 156000,
        stock: 8,
        featuredRank: 2,
        tag: 'Tri-Mode',
        specBadge: 'Gasket · Hot-Swap · QMK',
        shortDesc: 'Chasis mecanizado en aluminio, montaje gasket silencioso, switches lubricados y perilla.',
        longDesc:
          'Compatible con macOS y Windows mediante selector físico. Batería de 4000 mAh, keycaps PBT doble inyección y perfil acústico limpio.',
        specs: [
          { label: 'Formato', value: '75% compacto (82 teclas + perilla)' },
          { label: 'Conexión', value: 'USB-C cableado, 2.4 GHz y BT 5.1' },
          { label: 'Switches', value: 'Lineales lubricados (Hot-Swap)' },
          { label: 'Firmware', value: 'macOS, Windows y Linux (QMK/VIA)' },
          { label: 'Peso', value: '1,32 kg (aluminio CNC)' }
        ],
        image: '../assets/images/demos/prod-tecnologia-teclado.jpg',
        imagePos: 'center center'
      },
      {
        id: 'na-per-04',
        sku: 'NA-PER-04',
        name: 'Mouse Ergonómico Inalámbrico Precision Pro',
        category: 'Periféricos',
        price: 92500,
        stock: 13,
        featuredRank: 3,
        tag: 'Silencioso',
        specBadge: '8000 DPI · MagScroll · 3 Equipos',
        shortDesc: 'Rueda electromagnética ultrarrápida, sensor óptico de 8000 DPI y cambio instantáneo entre 3 equipos.',
        longDesc:
          'Diseñado para jornadas extensas de código, planillas o edición. Funciona sobre vidrio, carga por USB-C y entrega hasta 70 días de uso por carga.',
        specs: [
          { label: 'Sensor', value: 'Óptico 8000 DPI apto sobre vidrio' },
          { label: 'Conectividad', value: 'Bluetooth Low Energy + receptor 2.4 GHz' },
          { label: 'Autonomía', value: 'Hasta 70 días · Carga rápida USB-C' },
          { label: 'Botones', value: '7 programables con clics silenciosos' },
          { label: 'Garantía', value: '12 meses oficial' }
        ],
        image: '../assets/images/demos/prod-tecnologia-mouse.jpg',
        imagePos: 'center center'
      },
      {
        id: 'na-aud-05',
        sku: 'NA-AUD-05',
        name: 'Parlante Acústico de Estudio Mono / Par',
        category: 'Audio',
        price: 214000,
        stock: 6,
        featuredRank: 4,
        tag: 'Hi-Fi Desk',
        specBadge: '60W RMS · Tweeter seda',
        shortDesc: 'Monitor compacto con amplificación Clase D, carcasa acústica antivibración y Bluetooth aptX.',
        longDesc:
          'Entrega claridad vocal e imagen estéreo nítida ocupando una fracción del escritorio. Incluye entrada balanceada TRS, RCA y salida frontal de auriculares.',
        specs: [
          { label: 'Potencia RMS', value: '60 W Clase D de baja distorsión' },
          { label: 'Respuesta', value: '58 Hz - 20 kHz (+/- 3 dB)' },
          { label: 'Entradas', value: 'TRS balanceado, RCA y BT aptX' },
          { label: 'Dimensiones', value: '14 x 21 x 16 cm' },
          { label: 'Incluye', value: 'Pads aislantes y cables blindados' }
        ],
        image: '../assets/images/demos/prod-tecnologia-parlante.jpg',
        imagePos: 'center center'
      },
      {
        id: 'na-esc-03',
        sku: 'NA-ESC-03',
        name: 'Soporte Articulado Aluminio + Hub USB-C',
        category: 'Escritorio',
        price: 84500,
        stock: 12,
        featuredRank: 5,
        tag: 'Ergonomía',
        specBadge: 'Aluminio · VESA / Notebook',
        shortDesc: 'Elevación ergonómica para pantalla o notebook con canal oculto de cables y terminación grafito.',
        longDesc:
          'Libera superficie de trabajo y corrige la postura cervical. Su base fresada con pads de silicona absorbe vibraciones del teclado mecánico.',
        specs: [
          { label: 'Compatibilidad', value: 'Notebooks 13" a 17" / Monitores' },
          { label: 'Material', value: 'Aluminio anodizado grafito mate' },
          { label: 'Ángulo', value: 'Ajuste continuo en altura e inclinación' },
          { label: 'Gestión', value: 'Canal posterior pasa-cables integrado' },
          { label: 'Despacho', value: '24 h hábiles a todo el país' }
        ],
        image: '../assets/images/demos/prod-tecnologia-soporte.jpg',
        imagePos: 'center center'
      },
      {
        id: 'na-esc-06',
        sku: 'NA-ESC-06',
        name: 'Kit Setup Completo Escritorio + Luz Barra',
        category: 'Escritorio',
        price: 168000,
        stock: 7,
        featuredRank: 6,
        tag: 'Bundle Pro',
        specBadge: 'Desk Mat + Barra LED + GaN 100W',
        shortDesc: 'Barra LED asimétrica antireflejo para monitor, desk mat merino 90x40 y fuente GaN 100W IRAM.',
        longDesc:
          'Combo pensado para transformar la iluminación y energía del escritorio con un solo cable. Ilumina la superficie sin generar brillo sobre la pantalla.',
        specs: [
          { label: 'Incluye', value: 'Barra LED 2700-6500K + Desk Mat + GaN 100W' },
          { label: 'Control luz', value: 'Dial inalámbrico táctil de brillo y tono' },
          { label: 'Cargador', value: '2x USB-C PD 100W + 1x USB-A ficha AR' },
          { label: 'Desk Mat', value: 'Fieltro merino 90 x 40 cm antideslizante' },
          { label: 'Garantía', value: '12 meses oficial en Argentina' }
        ],
        image: '../assets/images/demos/cat-tecnologia-hero.jpg',
        imagePos: 'center center'
      }
    ]
  }
});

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
  modalQty: 1,
  drawerOpen: false
};

let lastFocusedElement = null;
let prevSubtotal = 0;
let prevTotal = 0;

function formatArs(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}

function getActiveRubro() {
  return RUBRO_CATALOGS[state.rubroId] || RUBRO_CATALOGS[DEFAULT_RUBRO_ID];
}

function notify(message) {
  showToast(document.getElementById('demo-toast'), message, 2600);
}

/**
 * Carga el estado persistido del carrito y notas del cliente para el rubro indicado.
 *
 * Precondiciones:
 * - `rubroId` existe en `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza `state.cart`, `state.customerName`, `state.customerNote` y `state.lastConfirmedOrder`.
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
    Object.entries(saved.cart).forEach(([productId, qty]) => {
      const product = rubro.products.find((p) => p.id === productId);
      const parsed = Math.floor(Number(qty));
      if (product && parsed > 0) validCart[productId] = Math.min(parsed, product.stock);
    });
  }

  state.cart = validCart;
  state.customerName = typeof saved.customerName === 'string' ? saved.customerName : '';
  state.customerNote = typeof saved.customerNote === 'string' ? saved.customerNote : '';
  state.lastConfirmedOrder =
    saved.lastConfirmedOrder && typeof saved.lastConfirmedOrder === 'object' ? saved.lastConfirmedOrder : null;
}

function persistRubroState() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, {
    cart: state.cart,
    customerName: state.customerName,
    customerNote: state.customerNote,
    lastConfirmedOrder: state.lastConfirmedOrder
  });
}

/**
 * Calcula los totales del carrito activo, unidades y umbral de envío bonificado.
 *
 * Precondiciones:
 * - `state.cart` contiene cantidades positivas de productos válidos del rubro activo.
 *
 * Postcondiciones:
 * - Devuelve `{ items, totalUnits, subtotal, shipping, total, remainingForFree, freeProgressPct }`.
 */
function computeCartMetrics() {
  const rubro = getActiveRubro();
  const items = [];
  let totalUnits = 0;
  let subtotal = 0;

  Object.entries(state.cart).forEach(([productId, qty]) => {
    const product = rubro.products.find((p) => p.id === productId);
    if (!product || qty <= 0) return;
    const lineTotal = product.price * qty;
    totalUnits += qty;
    subtotal += lineTotal;
    items.push({ product, qty, lineTotal });
  });

  const shipping = subtotal === 0 ? 0 : subtotal >= rubro.freeShippingThreshold ? 0 : rubro.standardShippingCost;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, rubro.freeShippingThreshold - subtotal);
  const freeProgressPct = Math.min(100, Math.round((subtotal / rubro.freeShippingThreshold) * 100));

  return { items, totalUnits, subtotal, shipping, total, remainingForFree, freeProgressPct };
}

/**
 * Construye el mensaje estructurado de pedido para enviar por WhatsApp.
 *
 * Precondiciones:
 * - `metrics` proviene de `computeCartMetrics()`.
 *
 * Postcondiciones:
 * - Devuelve el texto listo para codificar con `buildWhatsAppUrl`.
 */
function buildOrderWhatsAppMessage(metrics) {
  const rubro = getActiveRubro();
  const lines = [`Hola ${rubro.brandName}, armé este pedido desde el catálogo online:`];

  if (state.lastConfirmedOrder && state.lastConfirmedOrder.code) {
    lines.push(`Código de referencia: ${state.lastConfirmedOrder.code}`);
  }
  lines.push('');

  metrics.items.forEach(({ product, qty, lineTotal }) => {
    lines.push(`- ${qty}x ${product.name} (${product.sku}): ${formatArs(lineTotal)}`);
  });

  lines.push('');
  lines.push(`Subtotal: ${formatArs(metrics.subtotal)}`);
  lines.push(`Envío estimado: ${metrics.shipping === 0 ? 'Bonificado' : formatArs(metrics.shipping)}`);
  lines.push(`Total estimado: ${formatArs(metrics.total)}`);

  if (state.customerName.trim()) lines.push(`Nombre: ${state.customerName.trim()}`);
  if (state.customerNote.trim()) lines.push(`Notas / entrega: ${state.customerNote.trim()}`);

  lines.push('');
  lines.push('(Pedido generado desde la demo interactiva de TALVEN)');
  return lines.join('\n');
}

function triggerCartPulse(delta = 1) {
  const btn = document.getElementById('nav-cart-btn');
  const fly = document.getElementById('nav-cart-fly');
  if (btn) {
    btn.classList.remove('is-cart-pulse');
    void btn.offsetWidth;
    btn.classList.add('is-cart-pulse');
  }
  if (fly && delta > 0) {
    fly.textContent = `+${delta}`;
    fly.classList.remove('is-flying');
    void fly.offsetWidth;
    fly.classList.add('is-flying');
  }
}

/**
 * Abre o cierra el panel deslizable del carrito gestionando foco y bloqueo de scroll.
 *
 * Precondiciones:
 * - Existen `#cart-drawer` y `#cart-drawer-backdrop` en el DOM.
 *
 * Postcondiciones:
 * - Sincroniza clases `.is-open`, atributos ARIA y foco accesible.
 */
function setDrawerOpen(isOpen) {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const triggerBtn = document.getElementById('nav-cart-btn');
  if (!drawer || !backdrop) return;

  state.drawerOpen = Boolean(isOpen);
  drawer.classList.toggle('is-open', state.drawerOpen);
  backdrop.classList.toggle('is-open', state.drawerOpen);
  drawer.setAttribute('aria-hidden', String(!state.drawerOpen));
  backdrop.setAttribute('aria-hidden', String(!state.drawerOpen));
  if (triggerBtn) triggerBtn.setAttribute('aria-expanded', String(state.drawerOpen));

  document.body.style.overflow = state.drawerOpen || state.modalProductId ? 'hidden' : '';

  if (state.drawerOpen) {
    lastFocusedElement = document.activeElement;
    const closeBtn = document.getElementById('drawer-close-btn');
    if (closeBtn) window.setTimeout(() => closeBtn.focus(), 60);
  } else if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && !state.modalProductId) {
    lastFocusedElement.focus();
  }
}

function getFilteredProducts() {
  const rubro = getActiveRubro();
  const q = state.search.trim().toLowerCase();

  const filtered = rubro.products.filter((product) => {
    if (state.category !== 'Todas' && product.category !== state.category) return false;
    if (!q) return true;
    return [product.name, product.sku, product.category, product.shortDesc, product.tag, product.specBadge || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const sorted = [...filtered];
  if (state.sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (state.sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (state.sort === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  else sorted.sort((a, b) => a.featuredRank - b.featuredRank);

  return sorted;
}

/**
 * Aplica identidad visual, textos del hero, menú lateral y controles según el rubro activo.
 *
 * Precondiciones:
 * - `state.rubroId` apunta a una entrada válida de `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza `data-theme`, fotografía del hero, barra lateral de gastronomía y enlaces de marca.
 */
function renderRubroIdentity() {
  const rubro = getActiveRubro();
  const stage = document.getElementById('site-stage');
  if (stage) stage.setAttribute('data-theme', rubro.theme);

  document.title = `${rubro.brandName} — ${rubro.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('store-brand-mark', rubro.brandMark);
  setText('store-brand-name', rubro.brandName);
  setText('store-brand-tagline', rubro.tagline);
  setText('hero-kicker', rubro.kicker);
  setText('hero-title', rubro.heroTitle);
  setText('hero-lead', rubro.heroLead);
  setText('hero-caption', rubro.heroCaption);
  setText('drawer-brand-kicker', `${rubro.brandName} · Pedido online`);

  const ctaPrimary = document.querySelector('#hero-cta-primary span');
  if (ctaPrimary) ctaPrimary.textContent = rubro.heroCtaPrimary;

  const heroPhoto = document.getElementById('hero-photo');
  if (heroPhoto) {
    heroPhoto.src = rubro.heroImage;
    heroPhoto.alt = rubro.heroImageAlt;
  }

  const highlightsEl = document.getElementById('hero-highlights');
  if (highlightsEl) {
    highlightsEl.innerHTML = rubro.highlights
      .map((item) => `<span class="store-hero__highlight-item">${escapeHtml(item)}</span>`)
      .join('');
  }

  const sidebar = document.getElementById('market-sidebar');
  const shippingNote = document.getElementById('market-shipping-note');
  if (sidebar) sidebar.hidden = rubro.layoutMode !== 'menu';
  if (shippingNote) {
    shippingNote.textContent = `Envío bonificado en CABA superando ${formatArs(rubro.freeShippingThreshold)}. Pedidos hasta las 15 h se entregan hoy.`;
  }

  const searchInput = document.getElementById('catalog-search');
  if (searchInput) searchInput.placeholder = rubro.searchPlaceholder;

  const nameInput = document.getElementById('customer-name');
  if (nameInput) nameInput.value = state.customerName;

  const noteInput = document.getElementById('customer-note');
  if (noteInput) {
    noteInput.placeholder = rubro.notePlaceholder;
    noteInput.value = state.customerNote;
  }

  const footerBrand = document.getElementById('store-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(rubro.brandName)}</strong> — Comercio ficticio de ejemplo (${escapeHtml(
      rubro.rubroLabel
    )}). Cambiá el rubro desde la barra superior para ver otro formato y arquitectura comercial.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo de tienda comercial con "${rubro.brandName}" (${rubro.rubroLabel}) y quiero una web así para mi negocio.`
      )
    );
  }

  renderWeeklySpotlight();
}

function renderWeeklySpotlight() {
  const section = document.getElementById('weekly-spotlight');
  if (!section) return;

  const rubro = getActiveRubro();
  if (!rubro.weeklySpotlight) {
    section.hidden = true;
    section.innerHTML = '';
    return;
  }

  const spot = rubro.weeklySpotlight;
  const product = rubro.products.find((p) => p.id === spot.productId);
  if (!product) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  section.innerHTML = `
    <article class="weekly-card">
      <div class="weekly-card__media">
        <img
          class="weekly-card__img"
          src="${escapeHtml(product.image)}"
          alt="${escapeHtml(product.name)}"
          style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="weekly-card__body">
        <span class="weekly-card__kicker">${escapeHtml(spot.kicker)}</span>
        <h3 class="weekly-card__title">${escapeHtml(spot.title)}</h3>
        <p class="weekly-card__desc">${escapeHtml(spot.desc)}</p>
        <div class="weekly-card__footer">
          <span class="weekly-card__price">${formatArs(product.price)}</span>
          <button class="store-btn store-btn--primary store-btn--sm" type="button" data-spotlight-add="${escapeHtml(product.id)}">
            + ${escapeHtml(spot.ctaLabel)}
          </button>
          <button class="store-btn store-btn--outline store-btn--sm" type="button" data-action="detail" data-product-id="${escapeHtml(product.id)}">
            Ver contenido
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderCategoryControls() {
  const rubro = getActiveRubro();
  const allCats = ['Todas', ...rubro.categories];

  const navLinks = document.getElementById('store-nav-categories');
  if (navLinks) {
    navLinks.innerHTML = allCats
      .map(
        (cat) => `
        <button type="button" class="store-nav__cat-btn ${state.category === cat ? 'is-active' : ''}" data-nav-category="${escapeHtml(cat)}">
          ${escapeHtml(cat === 'Todas' ? 'Todo' : cat)}
        </button>
      `
      )
      .join('');
  }

  const filterWrap = document.getElementById('category-filters');
  if (filterWrap) {
    filterWrap.innerHTML = allCats
      .map((cat) => {
        const count = cat === 'Todas' ? rubro.products.length : rubro.products.filter((p) => p.category === cat).length;
        const isActive = state.category === cat;
        return `
          <button type="button" class="cat-pill ${isActive ? 'is-active' : ''}" data-category="${escapeHtml(cat)}" aria-pressed="${isActive}">
            <span>${escapeHtml(cat)}</span>
            <span class="cat-pill__count">${count}</span>
          </button>
        `;
      })
      .join('');
  }

  const marketList = document.getElementById('market-category-list');
  if (marketList) {
    marketList.innerHTML = allCats
      .map((cat) => {
        const count = cat === 'Todas' ? rubro.products.length : rubro.products.filter((p) => p.category === cat).length;
        const isActive = state.category === cat;
        return `
          <button type="button" class="market-cat-btn ${isActive ? 'is-active' : ''}" data-category="${escapeHtml(cat)}" aria-pressed="${isActive}">
            <span>${escapeHtml(cat === 'Todas' ? 'Toda la carta' : cat)}</span>
            <span class="market-cat-btn__count">${count}</span>
          </button>
        `;
      })
      .join('');
  }
}

/**
 * Renderiza el catálogo usando filas horizontales tipo menú para Gastronomía
 * o tarjetas adaptadas por rubro para Hogar, Indumentaria y Tecnología.
 *
 * Precondiciones:
 * - Existen `#product-grid` y `#results-meta` en el DOM.
 *
 * Postcondiciones:
 * - Actualiza el listado con fotografía local real y acciones de suma/detalle.
 */
function renderProducts() {
  const grid = document.getElementById('product-grid');
  const meta = document.getElementById('results-meta');
  if (!grid) return;

  const rubro = getActiveRubro();
  const products = getFilteredProducts();

  if (meta) {
    const suffix = products.length === 1 ? 'producto' : 'productos';
    meta.textContent = `Mostrando ${products.length} de ${rubro.products.length} ${suffix}`;
  }

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">No encontramos coincidencias</h3>
        <p class="empty-state__text">
          Probá con otro término de búsqueda o volvé a mostrar todas las categorías de ${escapeHtml(rubro.brandName)}.
        </p>
        <button id="btn-reset-filters" class="store-btn store-btn--primary store-btn--sm" type="button">
          Ver todo el catálogo
        </button>
      </div>
    `;
    return;
  }

  if (rubro.layoutMode === 'menu') {
    grid.innerHTML = products
      .map((product) => {
        const inCart = state.cart[product.id] || 0;
        const reachedStock = inCart >= product.stock;
        return `
          <article class="menu-row" data-product-id="${escapeHtml(product.id)}">
            <div class="menu-row__thumb-wrap" data-action="detail" data-product-id="${escapeHtml(product.id)}">
              <img
                class="menu-row__img"
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div class="menu-row__info">
              <div class="menu-row__top">
                <span class="menu-row__cat">${escapeHtml(product.category)}</span>
                ${product.specBadge ? `<span class="menu-row__spec">${escapeHtml(product.specBadge)}</span>` : ''}
                ${inCart > 0 ? `<span class="product-card__in-cart">${inCart} en pedido</span>` : ''}
              </div>
              <h3 class="menu-row__title" data-action="detail" data-product-id="${escapeHtml(product.id)}">
                ${escapeHtml(product.name)}
              </h3>
              <p class="menu-row__desc">${escapeHtml(product.shortDesc)}</p>
            </div>

            <div class="menu-row__aside">
              <span class="menu-row__price">${formatArs(product.price)}</span>
              <div class="menu-row__actions">
                <button type="button" class="menu-row__detail-link" data-action="detail" data-product-id="${escapeHtml(product.id)}">
                  Detalle
                </button>
                <button
                  type="button"
                  class="store-btn store-btn--primary store-btn--sm"
                  data-action="add"
                  data-product-id="${escapeHtml(product.id)}"
                  ${reachedStock ? 'disabled' : ''}
                >
                  ${reachedStock ? 'Tope stock' : '+ Sumar'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
    return;
  }

  grid.innerHTML = products
    .map((product) => {
      const inCart = state.cart[product.id] || 0;
      const reachedStock = inCart >= product.stock;
      const showSpecLine = rubro.layoutMode === 'hardware' && product.specBadge;

      return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
          <div class="product-card__media" data-action="detail" data-product-id="${escapeHtml(product.id)}">
            <img
              class="product-card__img"
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.name)}"
              style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
              loading="lazy"
              decoding="async"
            />
            <div class="product-card__badges">
              <span class="product-card__tag">${escapeHtml(product.tag)}</span>
              ${inCart > 0 ? `<span class="product-card__in-cart">${inCart} en pedido</span>` : ''}
            </div>
            <div class="product-card__quickbar">
              <button
                type="button"
                class="quickbar-btn quickbar-btn--add"
                data-action="add"
                data-product-id="${escapeHtml(product.id)}"
                ${reachedStock ? 'disabled' : ''}
              >
                ${reachedStock ? 'Stock máximo' : '+ Sumar al pedido'}
              </button>
              <button
                type="button"
                class="quickbar-btn quickbar-btn--detail"
                data-action="detail"
                data-product-id="${escapeHtml(product.id)}"
              >
                Detalle
              </button>
            </div>
          </div>

          <div class="product-card__body">
            <div class="product-card__meta-row">
              <span>${escapeHtml(product.category)}</span>
              <span>${escapeHtml(product.sku)}</span>
            </div>
            <h3 class="product-card__title" data-action="detail" data-product-id="${escapeHtml(product.id)}">
              ${escapeHtml(product.name)}
            </h3>
            ${showSpecLine ? `<div class="product-card__spec">${escapeHtml(product.specBadge)}</div>` : ''}
            <p class="product-card__desc">${escapeHtml(product.shortDesc)}</p>
            <div class="product-card__foot">
              <span class="product-card__price">${formatArs(product.price)}</span>
              <button
                type="button"
                class="product-card__mobile-add"
                data-action="add"
                data-product-id="${escapeHtml(product.id)}"
                ${reachedStock ? 'disabled' : ''}
              >
                + Sumar
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

/**
 * Actualiza el contenido del carrito off-canvas, progreso de envío, totales animados y enlace WhatsApp.
 *
 * Precondiciones:
 * - Existen los elementos del drawer en `demos/web-catalogo.html`.
 *
 * Postcondiciones:
 * - Refleja ítems, subtotal/total animados con `animateNumber` y URL actualizada de WhatsApp.
 */
function renderCartDrawer(animateTotals = true) {
  const rubro = getActiveRubro();
  const metrics = computeCartMetrics();

  const navCount = document.getElementById('nav-cart-count');
  const drawerBadge = document.getElementById('drawer-count-badge');
  if (navCount) navCount.textContent = String(metrics.totalUnits);
  if (drawerBadge) drawerBadge.textContent = `${metrics.totalUnits} u.`;

  const meterLabel = document.getElementById('shipping-meter-label');
  const meterPct = document.getElementById('shipping-meter-pct');
  const meterFill = document.getElementById('shipping-meter-fill');
  if (meterLabel && meterPct && meterFill) {
    if (metrics.subtotal >= rubro.freeShippingThreshold) {
      meterLabel.textContent = 'Envío bonificado desbloqueado para este pedido';
      meterPct.textContent = '100%';
    } else {
      meterLabel.textContent = `Sumá ${formatArs(metrics.remainingForFree)} para envío bonificado`;
      meterPct.textContent = `${metrics.freeProgressPct}%`;
    }
    meterFill.style.width = `${metrics.freeProgressPct}%`;
  }

  const confirmBanner = document.getElementById('order-confirm-banner');
  const confirmCode = document.getElementById('confirm-order-code');
  const confirmSummary = document.getElementById('confirm-order-summary');
  if (confirmBanner && confirmCode && confirmSummary) {
    if (state.lastConfirmedOrder) {
      confirmBanner.hidden = false;
      confirmCode.textContent = `Código ${state.lastConfirmedOrder.code} · ${state.lastConfirmedOrder.timestamp}`;
      confirmSummary.textContent = `${state.lastConfirmedOrder.units} ${
        state.lastConfirmedOrder.units === 1 ? 'unidad' : 'unidades'
      } por ${formatArs(state.lastConfirmedOrder.total)}. Podés enviarlo ahora por WhatsApp o seguir editando el carrito.`;
    } else {
      confirmBanner.hidden = true;
    }
  }

  const itemsWrap = document.getElementById('order-items');
  if (itemsWrap) {
    if (metrics.items.length === 0) {
      itemsWrap.innerHTML = `
        <div class="drawer-empty">
          Todavía no sumaste productos a tu pedido en <strong>${escapeHtml(
            rubro.brandName
          )}</strong>. Elegí cualquier producto del catálogo para agregar en un clic.
        </div>
      `;
    } else {
      itemsWrap.innerHTML = metrics.items
        .map(
          ({ product, qty, lineTotal }) => `
          <div class="order-item">
            <img
              class="order-item__thumb"
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.name)}"
              style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
            />
            <div>
              <div class="order-item__top">
                <div class="order-item__name">${escapeHtml(product.name)}</div>
                <button
                  type="button"
                  class="order-item__remove"
                  data-cart-action="remove"
                  data-product-id="${escapeHtml(product.id)}"
                  aria-label="Quitar ${escapeHtml(product.name)}"
                >
                  Quitar
                </button>
              </div>
              <div class="order-item__bottom">
                <div class="qty-stepper" aria-label="Cantidad de ${escapeHtml(product.name)}">
                  <button type="button" class="qty-stepper__btn" data-cart-action="dec" data-product-id="${escapeHtml(product.id)}" aria-label="Restar unidad">-</button>
                  <span class="qty-stepper__val">${qty}</span>
                  <button type="button" class="qty-stepper__btn" data-cart-action="inc" data-product-id="${escapeHtml(product.id)}" ${qty >= product.stock ? 'disabled' : ''} aria-label="Sumar unidad">+</button>
                </div>
                <span class="order-item__price">${formatArs(lineTotal)}</span>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    }
  }

  const subtotalEl = document.getElementById('order-subtotal');
  const shippingEl = document.getElementById('order-shipping');
  const totalEl = document.getElementById('order-total');

  animateNumber(subtotalEl, animateTotals ? prevSubtotal : metrics.subtotal, metrics.subtotal, formatArs, 280);
  animateNumber(totalEl, animateTotals ? prevTotal : metrics.total, metrics.total, formatArs, 280);
  prevSubtotal = metrics.subtotal;
  prevTotal = metrics.total;

  if (shippingEl) {
    shippingEl.textContent =
      metrics.subtotal === 0 ? '$ 0' : metrics.shipping === 0 ? 'Bonificado' : formatArs(metrics.shipping);
  }

  const hasItems = metrics.items.length > 0;
  const confirmBtn = document.getElementById('btn-confirm-order');
  const clearBtn = document.getElementById('btn-clear-order');
  const waBtn = document.getElementById('btn-send-whatsapp');

  if (confirmBtn) confirmBtn.disabled = !hasItems;
  if (clearBtn) clearBtn.disabled = !hasItems;
  if (waBtn) {
    waBtn.setAttribute('aria-disabled', String(!hasItems));
    waBtn.href = hasItems ? buildWhatsAppUrl(buildOrderWhatsAppMessage(metrics)) : '#catalogo-principal';
  }
}

function updateCartQuantity(productId, delta, sourceBtn = null) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  if (!product) return;

  const current = state.cart[productId] || 0;
  const next = Math.max(0, Math.min(product.stock, current + delta));

  if (next === 0) delete state.cart[productId];
  else state.cart[productId] = next;

  state.lastConfirmedOrder = null;
  persistRubroState();
  renderCartDrawer(true);
  renderProducts();

  if (delta > 0 && next > current) {
    triggerCartPulse(delta);
    notify(`Sumaste ${product.name} al pedido`);
    if (sourceBtn) {
      const original = sourceBtn.textContent;
      sourceBtn.classList.add('is-added');
      sourceBtn.textContent = 'Agregado';
      window.setTimeout(() => {
        sourceBtn.classList.remove('is-added');
        sourceBtn.textContent = original;
      }, 850);
    }
  } else if (delta > 0 && next === current) {
    notify(`Alcanzaste el stock disponible (${product.stock} u.)`);
  }
}

/**
 * Abre el modal Quick-View con fotografía real y especificaciones del producto.
 *
 * Precondiciones:
 * - `productId` existe en el rubro activo.
 *
 * Postcondiciones:
 * - Muestra `#product-modal-backdrop`, bloquea el scroll y mueve el foco al cierre.
 */
function openProductModal(productId) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  const backdrop = document.getElementById('product-modal-backdrop');
  if (!product || !backdrop) return;

  lastFocusedElement = document.activeElement;
  state.modalProductId = product.id;
  state.modalQty = 1;

  const preview = document.getElementById('modal-product-preview');
  const skuEl = document.getElementById('modal-product-sku');
  const titleEl = document.getElementById('modal-product-title');
  const descEl = document.getElementById('modal-product-desc');
  const specsEl = document.getElementById('modal-product-specs');
  const priceEl = document.getElementById('modal-product-price');
  const qtyValEl = document.getElementById('modal-qty-val');

  if (preview) {
    preview.innerHTML = `<img class="site-modal__img" src="${escapeHtml(product.image)}" alt="${escapeHtml(
      product.name
    )}" style="object-position: ${escapeHtml(product.imagePos || 'center center')}" />`;
  }
  if (skuEl) skuEl.textContent = `${product.category} · ${product.sku} · Stock: ${product.stock} u.`;
  if (titleEl) titleEl.textContent = product.name;
  if (descEl) descEl.textContent = product.longDesc;
  if (priceEl) priceEl.textContent = formatArs(product.price);
  if (qtyValEl) qtyValEl.textContent = '1';

  if (specsEl) {
    specsEl.innerHTML = product.specs
      .map(
        (spec) => `
        <div class="modal-specs__row">
          <span class="modal-specs__k">${escapeHtml(spec.label)}</span>
          <span class="modal-specs__v">${escapeHtml(spec.value)}</span>
        </div>
      `
      )
      .join('');
  }

  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';

  const closeBtn = document.getElementById('modal-close-btn');
  if (closeBtn) closeBtn.focus();
}

function closeProductModal() {
  const backdrop = document.getElementById('product-modal-backdrop');
  if (!backdrop) return;
  backdrop.hidden = true;
  state.modalProductId = null;
  document.body.style.overflow = state.drawerOpen ? 'hidden' : '';

  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && !state.drawerOpen) {
    lastFocusedElement.focus();
  }
}

function confirmDemoOrder() {
  const rubro = getActiveRubro();
  const metrics = computeCartMetrics();
  if (metrics.items.length === 0) return;

  const codeNumber = String(1000 + Math.floor(Math.random() * 8999));
  const timeStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  state.lastConfirmedOrder = {
    code: `${rubro.orderPrefix}-${codeNumber}`,
    units: metrics.totalUnits,
    total: metrics.total,
    timestamp: `${timeStr} h`
  };

  persistRubroState();
  renderCartDrawer(false);
  notify(`Pedido ${state.lastConfirmedOrder.code} confirmado`);
}

/**
 * Cambia el rubro activo transformando formato, grilla, identidad visual y carrito persistido.
 *
 * Precondiciones:
 * - `nextRubroId` existe en `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Persiste la preferencia, restablece filtros y renderiza la tienda completa.
 */
function switchRubro(nextRubroId, announce = true) {
  if (!RUBRO_CATALOGS[nextRubroId]) return;

  closeProductModal();
  state.rubroId = nextRubroId;
  state.category = 'Todas';
  state.search = '';
  state.sort = 'featured';
  prevSubtotal = 0;
  prevTotal = 0;

  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });
  loadRubroState(nextRubroId);

  const rubroSelect = document.getElementById('rubro-select');
  const searchInput = document.getElementById('catalog-search');
  const clearBtn = document.getElementById('catalog-search-clear');
  const sortSelect = document.getElementById('catalog-sort');
  if (rubroSelect) rubroSelect.value = nextRubroId;
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.hidden = true;
  if (sortSelect) sortSelect.value = 'featured';

  renderRubroIdentity();
  renderCategoryControls();
  renderProducts();
  renderCartDrawer(false);

  if (announce) {
    const rubro = getActiveRubro();
    notify(`Cambiaste el formato a ${rubro.brandName} (${rubro.rubroLabel})`);
  }
}

function updateScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  bar.style.transform = `scaleX(${ratio})`;
}

function bindEvents() {
  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) {
    rubroSelect.addEventListener('change', (e) => switchRubro(e.target.value, true));
  }

  const searchWrap = document.getElementById('nav-search-wrap');
  const searchToggle = document.getElementById('nav-search-toggle');
  const searchInput = document.getElementById('catalog-search');
  const searchClear = document.getElementById('catalog-search-clear');

  if (searchToggle && searchWrap && searchInput) {
    searchToggle.addEventListener('click', () => {
      const willExpand = !searchWrap.classList.contains('is-expanded');
      searchWrap.classList.toggle('is-expanded', willExpand);
      searchToggle.setAttribute('aria-expanded', String(willExpand));
      if (willExpand) searchInput.focus();
    });

    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      if (searchClear) searchClear.hidden = state.search.trim().length === 0;
      renderProducts();
    });

    searchInput.addEventListener('blur', () => {
      if (!state.search.trim()) {
        searchWrap.classList.remove('is-expanded');
        searchToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      searchClear.hidden = true;
      renderProducts();
      searchInput.focus();
    });
  }

  const navCats = document.getElementById('store-nav-categories');
  if (navCats) {
    navCats.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nav-category]');
      if (!btn) return;
      state.category = btn.getAttribute('data-nav-category');
      renderCategoryControls();
      renderProducts();
      const target = document.getElementById('catalogo-principal');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const bindCategoryGroup = (containerId) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.category = btn.getAttribute('data-category');
      renderCategoryControls();
      renderProducts();
    });
  };
  bindCategoryGroup('category-filters');
  bindCategoryGroup('market-category-list');

  const sortSelect = document.getElementById('catalog-sort');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
  }

  const spotlight = document.getElementById('weekly-spotlight');
  if (spotlight) {
    spotlight.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-spotlight-add]');
      if (addBtn) {
        updateCartQuantity(addBtn.getAttribute('data-spotlight-add'), 1);
        return;
      }
      const detailBtn = e.target.closest('[data-action="detail"]');
      if (detailBtn) openProductModal(detailBtn.getAttribute('data-product-id'));
    });
  }

  const grid = document.getElementById('product-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      if (e.target.closest('#btn-reset-filters')) {
        state.category = 'Todas';
        state.search = '';
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.hidden = true;
        renderCategoryControls();
        renderProducts();
        return;
      }

      const addBtn = e.target.closest('[data-action="add"]');
      if (addBtn) {
        e.stopPropagation();
        updateCartQuantity(addBtn.getAttribute('data-product-id'), 1, addBtn);
        return;
      }

      const detailTrigger = e.target.closest('[data-action="detail"]');
      if (detailTrigger) openProductModal(detailTrigger.getAttribute('data-product-id'));
    });
  }

  const cartBtn = document.getElementById('nav-cart-btn');
  const heroCartBtn = document.getElementById('hero-cta-secondary');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerBackdrop = document.getElementById('cart-drawer-backdrop');

  if (cartBtn) cartBtn.addEventListener('click', () => setDrawerOpen(true));
  if (heroCartBtn) heroCartBtn.addEventListener('click', () => setDrawerOpen(true));
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

  const orderItems = document.getElementById('order-items');
  if (orderItems) {
    orderItems.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-cart-action');
      const productId = btn.getAttribute('data-product-id');
      if (action === 'inc') updateCartQuantity(productId, 1);
      if (action === 'dec') updateCartQuantity(productId, -1);
      if (action === 'remove') updateCartQuantity(productId, -999);
    });
  }

  const nameInput = document.getElementById('customer-name');
  if (nameInput) {
    nameInput.addEventListener('input', (e) => {
      state.customerName = e.target.value;
      persistRubroState();
      renderCartDrawer(false);
    });
  }

  const noteInput = document.getElementById('customer-note');
  if (noteInput) {
    noteInput.addEventListener('input', (e) => {
      state.customerNote = e.target.value;
      persistRubroState();
      renderCartDrawer(false);
    });
  }

  const confirmBtn = document.getElementById('btn-confirm-order');
  if (confirmBtn) confirmBtn.addEventListener('click', confirmDemoOrder);

  const clearBtn = document.getElementById('btn-clear-order');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.cart = {};
      state.lastConfirmedOrder = null;
      persistRubroState();
      renderCartDrawer(true);
      renderProducts();
      notify('Vaciaste el pedido actual');
    });
  }

  const modalBackdrop = document.getElementById('product-modal-backdrop');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalQtyDec = document.getElementById('modal-qty-dec');
  const modalQtyInc = document.getElementById('modal-qty-inc');
  const modalQtyVal = document.getElementById('modal-qty-val');
  const modalAddBtn = document.getElementById('modal-add-btn');

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProductModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeProductModal();
    });
  }

  if (modalQtyDec && modalQtyVal) {
    modalQtyDec.addEventListener('click', () => {
      state.modalQty = Math.max(1, state.modalQty - 1);
      modalQtyVal.textContent = String(state.modalQty);
    });
  }

  if (modalQtyInc && modalQtyVal) {
    modalQtyInc.addEventListener('click', () => {
      const product = getActiveRubro().products.find((p) => p.id === state.modalProductId);
      const maxStock = product ? product.stock : 10;
      state.modalQty = Math.min(maxStock, state.modalQty + 1);
      modalQtyVal.textContent = String(state.modalQty);
    });
  }

  if (modalAddBtn) {
    modalAddBtn.addEventListener('click', () => {
      if (!state.modalProductId) return;
      const pid = state.modalProductId;
      const qty = state.modalQty;
      closeProductModal();
      updateCartQuantity(pid, qty);
      setDrawerOpen(true);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (state.modalProductId) closeProductModal();
    else if (state.drawerOpen) setDrawerOpen(false);
  });

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
}

function init() {
  hydrateStaticWhatsAppLinks();
  bindEvents();

  const urlRubro = new URLSearchParams(window.location.search).get('rubro');
  const savedPref = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    (urlRubro && RUBRO_CATALOGS[urlRubro] && urlRubro) ||
    (savedPref.rubroId && RUBRO_CATALOGS[savedPref.rubroId] && savedPref.rubroId) ||
    DEFAULT_RUBRO_ID;

  switchRubro(initialRubro, false);
  updateScrollProgress();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
