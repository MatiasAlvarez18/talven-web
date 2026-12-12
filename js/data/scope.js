export const DIAGNOSTIC_SCENARIOS = Object.freeze([
  {
    id: 'stock-disperso',
    tag: 'Operación diaria',
    label: 'Llevo el stock, las ventas o los clientes en planillas sueltas y pierdo el control.',
    pillarId: 'management',
    inScope: true
  },
  {
    id: 'reportes-claros',
    tag: 'Toma de decisiones',
    label: 'Necesito reportes claros para saber qué vendo, qué falta reponer y cómo rinde el comercio.',
    pillarId: 'management',
    inScope: true
  },
  {
    id: 'sin-web',
    tag: 'Presencia online',
    label: 'Mi negocio no tiene sitio web o los clientes no encuentran información clara en Internet.',
    pillarId: 'digital',
    inScope: true
  },
  {
    id: 'catalogo-online',
    tag: 'Ventas y consultas',
    label: 'Quiero mostrar un catálogo de productos o servicios ordenado y facilitar consultas desde el celular.',
    pillarId: 'digital',
    inScope: true
  },
  {
    id: 'tareas-manuales',
    tag: 'Tiempo operativo',
    label: 'Respondemos las mismas consultas todos los días o pasamos datos a mano entre planillas y correos.',
    pillarId: 'automation',
    inScope: true
  },
  {
    id: 'herramientas-aisladas',
    tag: 'Integración',
    label: 'Uso varias herramientas que funcionan por separado y quiero conectarlas en un flujo ordenado.',
    pillarId: 'automation',
    inScope: true
  },
  {
    id: 'soporte-hardware',
    tag: 'Infraestructura física',
    label: 'Necesito soporte técnico de computadoras, impresoras o cableado de red en el local.',
    pillarId: null,
    inScope: false
  },
  {
    id: 'redes-pauta',
    tag: 'Marketing y redes',
    label: 'Busco gestión mensual de redes sociales, diseño de contenido diario o pauta publicitaria.',
    pillarId: null,
    inScope: false
  }
]);

export const SCOPE_MATRIX = Object.freeze({
  inScope: [
    {
      title: 'Software de gestión adaptado a tu operación',
      description:
        'Herramientas construidas alrededor de cómo trabajás realmente: stock, ventas, clientes, proveedores y reportes.'
    },
    {
      title: 'Sitios web profesionales y catálogos comerciales',
      description:
        'Páginas institucionales, catálogos y tiendas orientadas a informar con claridad y generar contactos reales.'
    },
    {
      title: 'Automatización de procesos e IA aplicada',
      description:
        'Flujos concretos para reducir carga manual, ordenar consultas iniciales y conectar plataformas existentes.'
    },
    {
      title: 'Asesoramiento y arquitectura tecnológica',
      description:
        'Evaluamos tu situación actual antes de desarrollar para recomendar solo lo que aporta retorno operativo.'
    }
  ],
  outOfScope: [
    {
      title: 'Soporte técnico de hardware o redes físicas',
      description:
        'No realizamos reparación de PCs, instalación de cámaras, cableado estructurado ni mantenimiento eléctrico.'
    },
    {
      title: 'Community management y campañas publicitarias',
      description:
        'No administramos cuentas de redes sociales ni pauta paga; construimos la base web a la que llegan tus clientes.'
    },
    {
      title: 'Software enlatado sin criterio operativo',
      description:
        'No vendemos licencias genéricas que te obligan a adaptar tu negocio a pantallas que no usás.'
    },
    {
      title: 'Implementaciones de IA sin proceso definido',
      description:
        'Aplicamos inteligencia artificial únicamente donde resuelve un cuello de botella real y medible.'
    }
  ]
});

export const FAQ_ITEMS = Object.freeze([
  {
    question: '¿Necesito saber de tecnología para trabajar con ustedes?',
    answer:
      'No. Traducimos tus necesidades operativas a soluciones concretas y te explicamos cada paso en lenguaje claro. Vos conocés tu negocio; nosotros diseñamos la arquitectura técnica para acompañarlo.'
  },
  {
    question: '¿Puedo empezar por una necesidad puntual y escalar después?',
    answer:
      'Sí. Diseñamos cada sistema, sitio web o automatización con una base modular. Podés arrancar resolviendo el punto más urgente —por ejemplo, control de stock o tu sitio institucional— y sumar módulos o integraciones a medida que tu operación crece.'
  },
  {
    question: '¿Trabajan con comercios chicos o solo con empresas grandes?',
    answer:
      'Trabajamos tanto con comercios y pymes que buscan ordenar su operación por primera vez como con empresas establecidas que necesitan modernizar procesos o integrar plataformas.'
  },
  {
    question: '¿Qué pasa si ya uso planillas de cálculo o herramientas actuales?',
    answer:
      'Antes de proponer un reemplazo, evaluamos qué herramientas te sirven hoy. Muchas veces podemos migrar tus datos existentes o conectar tus plataformas actuales mediante automatizaciones para evitar rehacer trabajo.'
  },
  {
    question: '¿Cómo sé si mi caso entra dentro de su alcance antes de comprometer presupuesto?',
    answer:
      'Podés usar el evaluador de esta página o escribirnos directamente por WhatsApp contándonos cómo operás hoy. En una primera conversación breve te indicamos con honestidad si podemos resolverlo y cuál sería el camino más conveniente.'
  }
]);
