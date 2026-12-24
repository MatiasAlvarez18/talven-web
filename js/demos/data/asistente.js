/** Catálogo, vocabulario y flujos de ejemplo de la suite de automatización. */
export const INITIAL_GREETING =
  'Hola, bienvenido al WhatsApp de Ferretería Técnica del Sur. Soy el asistente automático del negocio. Podés consultarme stock y precios, pedirme un presupuesto por cantidad, preguntar horarios y envíos, avisarme si tuviste un problema con un pedido o coordinar una reunión con un vendedor.';

export const QUICK_PROMPTS = Object.freeze([
  'Hola, tenés stock de taladro percutor y cuánto sale?',
  'Necesito presupuesto por 15 rollos de cable 2.5mm',
  'Qué horarios tienen y hacen envíos?',
  'Tuve un problema con el pedido #1042, llegó incompleto',
  'Quiero coordinar una reunión comercial'
]);

export const CATALOG = Object.freeze([
  {
    nombre: 'Taladro percutor 750W',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 98500,
    stock: 14,
    minimo: 5,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['taladro', 'percutor', '750w', 'agujereadora']
  },
  {
    nombre: 'Amoladora angular 115mm',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 76200,
    stock: 3,
    minimo: 6,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['amoladora', 'angular', 'moladora']
  },
  {
    nombre: 'Cable unipolar 2.5mm (rollo 100m)',
    unidad: 'rollo',
    unidadPlural: 'rollos',
    precio: 62400,
    stock: 22,
    minimo: 10,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['cable', 'unipolar', '2.5mm', '2,5mm', '2.5', 'rollo', 'rollos']
  },
  {
    nombre: 'Llave térmica bipolar 20A',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 11800,
    stock: 4,
    minimo: 12,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['termica', 'bipolar', '20a', 'disyuntor', 'llave termica']
  },
  {
    nombre: 'Caja tornillos autoperforantes x500',
    unidad: 'caja',
    unidadPlural: 'cajas',
    precio: 14900,
    stock: 38,
    minimo: 15,
    proveedor: 'Metalmecánica Litoral',
    keywords: ['tornillo', 'tornillos', 'autoperforante', 'autoperforantes', 'fijacion']
  },
  {
    nombre: 'Látex interior lavable 20L blanco',
    unidad: 'balde',
    unidadPlural: 'baldes',
    precio: 84000,
    stock: 9,
    minimo: 6,
    proveedor: 'Pinturas del Plata',
    keywords: ['latex', 'pintura', 'lavable', '20l', 'balde']
  },
  {
    nombre: 'Llave esférica bronce 3/4',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 16500,
    stock: 2,
    minimo: 8,
    proveedor: 'Sanitarios Roca Sur',
    keywords: ['esferica', 'bronce', '3/4', 'plomeria', 'valvula']
  },
  {
    nombre: 'Disco de corte metal 115mm (pack x10)',
    unidad: 'pack',
    unidadPlural: 'packs',
    precio: 19600,
    stock: 27,
    minimo: 10,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['disco', 'discos', 'corte', 'metal']
  }
]);

export const SPANISH_NUMBERS = Object.freeze({
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5,
  seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12,
  quince: 15, veinte: 20, treinta: 30, cincuenta: 50
});

export const NON_ITEM_NOUNS = new Set([
  'problema', 'inconveniente', 'reclamo', 'pedido', 'presupuesto', 'cotizacion',
  'reunion', 'llamada', 'visita', 'operador', 'asesor', 'vendedor', 'humano',
  'persona', 'consulta', 'envio', 'descuento', 'cuenta', 'factura', 'correo', 'mail'
]);

export const WORKFLOW_SCENARIOS = Object.freeze([
  {
    id: 'consultas_web',
    kicker: 'VENTAS Y SEGUIMIENTO',
    title: 'Consulta desde la web -> Seguimiento y aviso por WhatsApp',
    shortDesc:
      'Recibe el mensaje de un interesado, detecta si es urgente o compra grande, lo agenda para seguimiento y avisa al vendedor.',
    weeklyHoursSaved: 6.5,
    hoursBasis: 'Calculado sobre unas 45 consultas web por semana que hoy se responden y cargan a mano.',
    primaryLabel: 'Cliente o empresa',
    secondaryLabel: 'Por dónde llegó la consulta',
    secondaryOptions: ['Formulario de la web', 'Aviso en Google', 'Correo de ventas'],
    detailLabel: 'Consulta recibida',
    samples: [
      {
        primary: 'Constructora Delta S.R.L.',
        secondary: 'Formulario de la web',
        detail:
          'Hola, somos una constructora de Zona Norte. Necesitamos presupuesto por 40 rollos de cable 2.5mm y 10 taladros percutores con entrega urgente antes del viernes. Contacto: compras@deltaconstructora.com.ar / Tel 11 5842-9910.'
      },
      {
        primary: 'Estudio Arq. Méndez y Asoc.',
        secondary: 'Aviso en Google',
        detail:
          'Buen día, queremos abrir cuenta corriente para compras mensuales de pintura látex 20L y tornillos para tres obras en CABA. Nos pueden llamar hoy a la tarde al 11 4390-2214?'
      },
      {
        primary: 'Martín Pereyra',
        secondary: 'Correo de ventas',
        detail:
          'Quisiera consultar precios y horarios de retiro por el local para comprar 2 amoladoras angulares la semana que viene. Mi celular es 11 6112-4409.'
      }
    ],
    steps: [
      { id: 'receive', title: 'Recibe y ordena la consulta', desc: 'Toma el mensaje apenas llega y separa el nombre, teléfono y correo del cliente.', optional: false, delayMs: 360 },
      { id: 'evaluate', title: 'Evalúa qué pide y qué tan urgente es', desc: 'Detecta si es un pedido grande, si pide entrega urgente y estima el valor aproximado.', optional: false, delayMs: 480 },
      { id: 'followup', title: 'Agenda el seguimiento para tu equipo', desc: 'Deja el contacto guardado con responsable asignado para que nadie se olvide de responder.', optional: false, delayMs: 400 },
      { id: 'email', title: 'Enviar también resumen por correo', desc: 'Manda una copia prolija de la consulta a la casilla de ventas o gerencia.', optional: true, toggleLabel: 'Activar correo', delayMs: 300 },
      { id: 'whatsapp', title: 'Avisar por WhatsApp al encargado', desc: 'Envía un mensaje directo al celular del vendedor con el teléfono del cliente listo para llamar.', optional: true, toggleLabel: 'Activar WhatsApp', delayMs: 340 }
    ]
  },
  {
    id: 'facturas_comprobantes',
    kicker: 'ADMINISTRACIÓN Y PAGOS',
    title: 'Comprobante o factura recibida -> Carga administrativa y recordatorio de pago',
    shortDesc:
      'Lee los datos principales de una factura o remito, evita cargas duplicadas y agenda un recordatorio antes de que venza.',
    weeklyHoursSaved: 9.0,
    hoursBasis: 'Calculado sobre unos 60 comprobantes por semana que hoy se tipean uno por uno.',
    primaryLabel: 'Proveedor',
    secondaryLabel: 'Tipo de comprobante',
    secondaryOptions: ['Factura A', 'Orden de compra', 'Remito valorizado'],
    detailLabel: 'Detalle del comprobante recibido',
    samples: [
      {
        primary: 'ElectroNorte Distribuidora',
        secondary: 'Factura A',
        detail:
          'Factura A Nro 0004-00018422 | CUIT 30-71458920-4 | Fecha: 19/12/2026 | Vencimiento: 29/12/2026 | Detalle: 20 rollos cable unipolar 2.5mm + 15 llaves térmicas 20A | Total: $ 1.425.000'
      },
      {
        primary: 'Obras Civiles Berazategui SRL',
        secondary: 'Orden de compra',
        detail:
          'Orden Nro 0009-00004118 | CUIT 30-70981234-9 | Fecha: 19/12/2026 | Vencimiento: 24/12/2026 | Detalle: 8 baldes látex lavable 20L + 12 cajas tornillos autoperforantes | Total: $ 850.800 | Cuenta corriente 15 días'
      },
      {
        primary: 'Herramientas Andinas S.A.',
        secondary: 'Remito valorizado',
        detail:
          'Remito R Nro 0002-00009310 | CUIT 30-68224110-2 | Fecha: 19/12/2026 | Vencimiento: 05/01/2027 | Detalle: 6 taladros percutores 750W + 5 amoladoras 115mm | Total: $ 972.000'
      }
    ],
    steps: [
      { id: 'receive', title: 'Recibe el comprobante del proveedor', desc: 'Toma el documento enviado por correo o foto y verifica que esté legible.', optional: false, delayMs: 340 },
      { id: 'read', title: 'Lee número, CUIT, vencimiento y total', desc: 'Extrae los datos importantes sin que nadie tenga que copiarlos a mano.', optional: false, delayMs: 500 },
      { id: 'register', title: 'Carga el movimiento en administración', desc: 'Controla que esa factura no esté repetida y la suma a tus pagos pendientes.', optional: false, delayMs: 410 },
      { id: 'email', title: 'Enviar también resumen por correo', desc: 'Reenvía el comprobante ordenado al contador y lo guarda en la carpeta del mes.', optional: true, toggleLabel: 'Activar correo', delayMs: 300 },
      { id: 'whatsapp', title: 'Avisar por WhatsApp al encargado', desc: 'Agenda un recordatorio automático 48 hs antes del vencimiento para evitar intereses.', optional: true, toggleLabel: 'Activar recordatorio', delayMs: 340 }
    ]
  },
  {
    id: 'stock_minimo',
    kicker: 'STOCK Y COMPRAS',
    title: 'Stock por debajo del mínimo -> Borrador de pedido al proveedor',
    shortDesc:
      'Revisa qué productos se están quedando sin mercadería, calcula cuánto conviene reponer y arma el pedido separado por proveedor.',
    weeklyHoursSaved: 5.5,
    hoursBasis: 'Calculado sobre el control diario de faltantes y el armado semanal de pedidos a proveedores.',
    primaryLabel: 'Depósito o sucursal',
    secondaryLabel: 'Cuánto stock querés cubrir',
    secondaryOptions: [
      'Cubrir 15 días (el doble del mínimo)',
      'Cubrir 30 días (el triple del mínimo)',
      'Reponer justo hasta el mínimo'
    ],
    detailLabel: 'Productos con stock para revisar (podés cambiar números o nombres)',
    samples: [
      {
        primary: 'Depósito Central — Avellaneda',
        secondary: 'Cubrir 15 días (el doble del mínimo)',
        detail:
          'Amoladora angular 115mm — Quedan: 3 | Mínimo: 6 | Costo: $ 49.500 | Proveedor: Herramientas Andinas S.A.\nLlave térmica bipolar 20A — Quedan: 4 | Mínimo: 12 | Costo: $ 7.200 | Proveedor: ElectroNorte Distribuidora\nLlave esférica bronce 3/4 — Quedan: 2 | Mínimo: 8 | Costo: $ 10.200 | Proveedor: Sanitarios Roca Sur'
      },
      {
        primary: 'Sucursal Zona Norte — Munro',
        secondary: 'Cubrir 30 días (el triple del mínimo)',
        detail:
          'Látex interior lavable 20L blanco — Quedan: 3 | Mínimo: 6 | Costo: $ 56.000 | Proveedor: Pinturas del Plata\nCable unipolar 2.5mm (rollo 100m) — Quedan: 5 | Mínimo: 10 | Costo: $ 43.000 | Proveedor: ElectroNorte Distribuidora\nTaladro percutor 750W — Quedan: 14 | Mínimo: 5 | Costo: $ 64.000 | Proveedor: Herramientas Andinas S.A.'
      },
      {
        primary: 'Depósito Mayorista Sur',
        secondary: 'Reponer justo hasta el mínimo',
        detail:
          'Yerba mate 500g (pack x10) — Quedan: 9 | Mínimo: 18 | Costo: $ 20.400 | Proveedor: Cooperativa Misionera\nDetergente concentrado 5L (bidón x4) — Quedan: 6 | Mínimo: 12 | Costo: $ 22.800 | Proveedor: Química Oeste SRL\nBandeja térmica 103 (bolsa x200) — Quedan: 4 | Mínimo: 15 | Costo: $ 12.700 | Proveedor: Envases Sur S.A.'
      }
    ],
    steps: [
      { id: 'scan', title: 'Revisa los productos con poco stock', desc: 'Separa únicamente los artículos que bajaron del mínimo para no comprar de más.', optional: false, delayMs: 360 },
      { id: 'calc', title: 'Calcula cuánto conviene pedir', desc: 'Aplica la cobertura que elegiste y suma el costo estimado de reposición.', optional: false, delayMs: 460 },
      { id: 'draft', title: 'Prepara borrador de pedido por proveedor', desc: 'Agrupa los productos faltantes según cada proveedor para enviarlos en un clic.', optional: false, delayMs: 420 },
      { id: 'email', title: 'Enviar también resumen por correo', desc: 'Deja listo y enviado el detalle del pedido a la casilla de compras o del proveedor.', optional: true, toggleLabel: 'Activar correo', delayMs: 300 },
      { id: 'whatsapp', title: 'Avisar por WhatsApp al encargado', desc: 'Manda el resumen al responsable de compras con el monto total para que lo autorice.', optional: true, toggleLabel: 'Activar WhatsApp', delayMs: 340 }
    ]
  }
]);
