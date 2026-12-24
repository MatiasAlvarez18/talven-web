import { formatARS } from '../../utils/format.js';

/** Contenido y reglas de estimación de los cuatro perfiles profesionales. */
export const RUBRO_PROFILES = Object.freeze({
  contable: {
    id: 'contable',
    theme: 'contable',
    layout: 'swiss',
    codePrefix: 'EVA',
    brandMark: 'EVA',
    brandName: 'Estudio Vera & Asociados',
    brandSub: 'Estudio Contable y Fiscal · CABA y GBA',
    rubroLabel: 'Estudio Contable y Fiscal',
    navEstimatorLabel: 'Estimador de abono',
    navBookingLabel: 'Reservar consulta',
    heroKicker: 'Asesoría Contable y Fiscal · CABA y GBA',
    heroTitle: 'Orden contable y previsibilidad fiscal para tomar mejores decisiones.',
    heroLead:
      'Acompañamos a profesionales independientes, pymes y sociedades con liquidación mensual clara, alertas tempranas de vencimientos y tableros comprensibles.',
    heroCtaPrimary: 'Estimar abono mensual',
    heroCtaSecondary: 'Reservar consulta online',
    heroImage: '../assets/images/demos/inst-contable.webp',
    heroImageAlt: 'Sala ejecutiva de Estudio Vera & Asociados con documentación financiera',
    heroCaption: 'Oficinas en Microcentro · Atención presencial y virtual',
    credentials: [
      { k: 'Trayectoria', v: '+14 años en pymes y servicios' },
      { k: 'Matriculación', v: 'CPCECABA · Tomo 392' },
      { k: 'Respuesta', v: 'Menos de 24 h hábiles' },
      { k: 'Atención', v: 'Presencial CABA y virtual' }
    ],
    servicesKicker: 'Áreas de práctica',
    servicesTitle: 'Servicios contables estructurados por etapa.',
    servicesLead:
      'Cada plan combina cumplimiento impositivo al día, seguimiento preventivo y trato directo con un contador asignado.',
    services: [
      {
        id: 'monotributo',
        code: '01 · Independientes',
        badge: 'Régimen simplificado',
        title: 'Monotributo y profesionales',
        desc: 'Ordenamos tu facturación mensual, controlamos topes acumulados y evitamos recategorizaciones de oficio o exclusiones inesperadas.',
        deliverables: [
          'Control mensual de facturación y parámetros vigentes',
          'Ingresos Brutos local o Convenio Multilateral',
          'Recategorización semestral y certificaciones de ingresos'
        ],
        preset: { g1: 'monotributo', g2: 'tier1', rangeVal: 0, addon1: false, addon2: false },
        bookingType: 'Ordenamiento Monotributo / RI'
      },
      {
        id: 'pymes',
        code: '02 · Sociedades',
        badge: 'Gestión integral',
        title: 'Pymes, SRL y SA',
        desc: 'Contabilidad mensual, liquidaciones nacionales y provinciales con calendario anticipado y cierre de estados contables ordenado.',
        deliverables: [
          'Liquidación mensual de IVA, Libro IVA Digital e IIBB',
          'Conciliaciones bancarias y estados contables ante IGJ',
          'Proyección de Ganancias y planificación fiscal preventiva'
        ],
        preset: { g1: 'sociedad', g2: 'tier2', rangeVal: 6, addon1: true, addon2: true },
        bookingType: 'Diagnóstico Pyme / Sociedad'
      },
      {
        id: 'sueldos',
        code: '03 · Nómina',
        badge: 'Cumplimiento laboral',
        title: 'Liquidación de sueldos y F.931',
        desc: 'Administramos tu nómina respetando convenios colectivos, novedades mensuales y presentaciones en término ante ARCA y sindicatos.',
        deliverables: [
          'Recibos digitales y Libro de Sueldos Digital',
          'Cargas sociales F.931 y boletas sindicales en término',
          'Altas, bajas, vacaciones, SAC y liquidaciones finales'
        ],
        preset: { g1: 'sociedad', g2: 'tier2', rangeVal: 12, addon1: false, addon2: false },
        bookingType: 'Liquidación de Sueldos'
      },
      {
        id: 'auditoria',
        code: '04 · Control interno',
        badge: 'Firma matriculada',
        title: 'Auditoría y reportes de gestión',
        desc: 'Informes independientes de auditoría y revisión de circuitos administrativos para respaldar decisiones ante bancos y socios.',
        deliverables: [
          'Auditoría externa anual de estados contables',
          'Revisión de facturación, tesorería e inventarios',
          'Due diligence fiscal y tablero mensual de márgenes'
        ],
        preset: { g1: 'sociedad', g2: 'tier3', rangeVal: 16, addon1: true, addon2: true },
        bookingType: 'Auditoría y Balances'
      }
    ],
    estimator: {
      kicker: 'Honorarios transparentes',
      title: 'Estimador de abono mensual en vivo',
      lead: 'Ajustá encuadre fiscal, comprobantes y nómina para ver el rango mensual actualizado al instante.',
      outputKicker: 'Abono mensual referencial',
      g1Label: 'Tipo de contribuyente',
      g1Options: [
        { id: 'monotributo', label: 'Monotributista', base: 54000 },
        { id: 'ri', label: 'Resp. Inscripto', base: 122000 },
        { id: 'sociedad', label: 'Sociedad SRL / SA', base: 245000 }
      ],
      g2Label: 'Volumen de comprobantes por mes',
      g2FourCols: true,
      g2Options: [
        { id: 'tier1', label: 'Hasta 40', add: 0 },
        { id: 'tier2', label: '41 a 120', add: 44000 },
        { id: 'tier3', label: '121 a 300', add: 98000 },
        { id: 'tier4', label: 'Más de 300', add: 168000 }
      ],
      rangeLabel: 'Colaboradores en nómina (liquidación de sueldos)',
      rangeMin: 0,
      rangeMax: 30,
      rangeStep: 1,
      formatRange: (v) => (v === 0 ? 'Sin nómina' : `${v} ${v === 1 ? 'empleado' : 'empleados'}`),
      addon1Label: 'Convenio Multilateral (liquidación en 2 o más jurisdicciones)',
      addon2Label: 'Tablero mensual de resultados y proyección fiscal',
      defaultState: { g1: 'monotributo', g2: 'tier1', rangeVal: 0, addon1: false, addon2: false },
      calculate(est) {
        const g1 = this.g1Options.find((o) => o.id === est.g1) || this.g1Options[0];
        const g2 = this.g2Options.find((o) => o.id === est.g2) || this.g2Options[0];
        const payrollCost = est.rangeVal > 0 ? 28000 + est.rangeVal * 15500 : 0;
        const addon1Cost = est.addon1 ? 34000 : 0;
        const addon2Cost = est.addon2 ? 48000 : 0;
        const subtotal = g1.base + g2.add + payrollCost + addon1Cost + addon2Cost;
        const min = Math.round((subtotal * 0.92) / 1000) * 1000;
        const max = Math.round((subtotal * 1.1) / 1000) * 1000;

        const breakdown = [
          { k: `Base ${g1.label}`, v: formatARS(g1.base) },
          { k: `Comprobantes (${g2.label})`, v: g2.add > 0 ? `+ ${formatARS(g2.add)}` : 'Incluido' },
          { k: 'Nómina y F.931', v: payrollCost > 0 ? `+ ${formatARS(payrollCost)}` : 'Sin nómina' }
        ];
        if (addon1Cost > 0) breakdown.push({ k: 'Convenio Multilateral', v: `+ ${formatARS(addon1Cost)}` });
        if (addon2Cost > 0) breakdown.push({ k: 'Tablero mensual', v: `+ ${formatARS(addon2Cost)}` });

        const deliverables = [
          'Liquidaciones impositivas mensuales y calendario de alertas',
          'Control de cuenta corriente tributaria y domicilio electrónico',
          'Reunión inicial de diagnóstico y migración sin cargo'
        ];
        if (est.rangeVal > 0) deliverables.push(`Liquidación mensual para ${est.rangeVal} colaboradores + F.931`);
        if (est.addon2) deliverables.push('Informe ejecutivo mensual de caja, resultados e impuestos');

        return {
          min,
          max,
          unitNote: 'Valores mensuales orientativos en ARS (no incluye tasas de certificación de balance).',
          breakdown,
          deliverables,
          summaryText: `Estimación contable (${g1.label}, ${g2.label} comp./mes, ${est.rangeVal} empleados): ${formatARS(
            min
          )} a ${formatARS(max)} / mes.`
        };
      }
    },
    booking: {
      kicker: 'Agenda de diagnóstico',
      title: 'Reservá tu primera consulta en 3 pasos',
      lead: 'Elegí el tema, la fecha disponible y tus datos. Recibís tu código de turno al instante.',
      types: [
        { label: 'Ordenamiento Monotributo / RI', meta: '30 min · Diagnóstico fiscal' },
        { label: 'Diagnóstico Pyme / Sociedad', meta: '45 min · Con socio contable' },
        { label: 'Liquidación de Sueldos', meta: '30 min · Evaluación de nómina' },
        { label: 'Auditoría y Balances', meta: '45 min · Revisión de cierre' }
      ],
      modalities: [
        { label: 'Videollamada (Google Meet)', meta: 'Enlace automático' },
        { label: 'Presencial en oficina (CABA)', meta: 'Microcentro / Retiro' }
      ],
      slots: ['09:30', '11:00', '14:00', '15:30', '17:00'],
      extraLabel: 'Empresa o actividad',
      extraPlaceholder: 'Ej: Estudio de diseño / Comercio minorista'
    }
  },

  salud: {
    id: 'salud',
    theme: 'salud',
    layout: 'clinic',
    codePrefix: 'CDA',
    brandMark: 'CDA',
    brandName: 'Centro Dental Alvear',
    brandSub: 'Odontología Digital · Recoleta, CABA',
    rubroLabel: 'Consultorio Odontológico',
    navEstimatorLabel: 'Presupuesto',
    navBookingLabel: 'Pedir turno online',
    heroKicker: 'Clínica Odontológica Digital · Recoleta',
    heroTitle: 'Odontología serena, precisa y diagnóstico 3D desde la primera visita.',
    heroLead:
      'Combinamos prevención, ortodoncia invisible e implantología guiada con escáner intraoral sin moldes molestos. Pedí tu turno en menos de un minuto.',
    heroCtaPrimary: 'Estimar tratamiento',
    heroCtaSecondary: 'Pedir turno online',
    heroImage: '../assets/images/demos/inst-salud.webp',
    heroImageAlt: 'Consultorio odontológico luminoso y moderno de Centro Dental Alvear',
    heroCaption: '',
    credentials: [
      { k: 'Equipo clínico', v: '6 especialistas matriculados' },
      { k: 'Tecnología', v: 'Escáner intraoral 3D propio' },
      { k: 'Puntualidad', v: 'Turnos programados sin espera' },
      { k: 'Coberturas', v: 'OSDE, Swiss Medical y Particular' }
    ],
    servicesKicker: 'Especialidades clínicas',
    servicesTitle: 'Atención integral en un entorno luminoso y tranquilo.',
    servicesLead:
      'Cada especialidad cuenta con diagnóstico fotográfico digital y plan de tratamiento escrito antes de empezar.',
    services: [
      {
        id: 'general',
        code: 'Especialidad 01',
        title: 'Odontología General y Prevención',
        desc: 'Evaluación completa de piezas, encías y mordida acompañada de profilaxis ultrasónica suave sin molestias.',
        deliverables: ['Odontograma digital', 'Limpieza ultrasónica', 'Control periodontal'],
        preset: { g1: 'particular', g2: 'general', rangeVal: 1, addon1: true, addon2: false },
        bookingType: 'Primera consulta y diagnóstico'
      },
      {
        id: 'ortodoncia',
        code: 'Especialidad 02',
        title: 'Ortodoncia Invisible 3D',
        desc: 'Alineadores transparentes removibles diseñados a medida con simulación digital paso a paso antes de aprobar.',
        deliverables: ['Escaneo 3D sin pastas', 'Simulación previa', 'Controles cada 5 sem.'],
        preset: { g1: 'reintegro', g2: 'ortodoncia', rangeVal: 3, addon1: true, addon2: false },
        bookingType: 'Evaluación Ortodoncia Invisible'
      },
      {
        id: 'implantes',
        code: 'Especialidad 03',
        title: 'Implantología Guiada',
        desc: 'Reemplazo fijo de piezas con implantes certificados y coronas de porcelana libre de metal con ajuste natural.',
        deliverables: ['Plan quirúrgico 3D', 'Implantes certificados', 'Corona provisoria'],
        preset: { g1: 'particular', g2: 'implantes', rangeVal: 2, addon1: true, addon2: true },
        bookingType: 'Consulta Implantología'
      },
      {
        id: 'estetica',
        code: 'Especialidad 04',
        title: 'Estética Dental Conservadora',
        desc: 'Blanqueamiento clínico supervisado y carillas mínimamente invasivas que respetan tu estructura dental natural.',
        deliverables: ['Diseño de sonrisa', 'Blanqueamiento LED', 'Carillas cerámicas'],
        preset: { g1: 'particular', g2: 'estetica', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Limpieza y Estética Dental'
      }
    ],
    estimator: {
      kicker: 'Orientación de aranceles',
      title: 'Simulador orientativo de tratamiento',
      lead: 'Seleccioná tu cobertura, especialidad y alcance para ver un rango de referencia antes de tu turno.',
      outputKicker: 'Rango orientativo de atención',
      g1Label: 'Modalidad de cobertura',
      g1Options: [
        { id: 'particular', label: 'Particular', factor: 1 },
        { id: 'reintegro', label: 'Prepaga (Reintegro)', factor: 0.72 },
        { id: 'directo', label: 'OSDE / Swiss Directo', factor: 0.45 }
      ],
      g2Label: 'Especialidad principal',
      g2FourCols: true,
      g2Options: [
        { id: 'general', label: 'Control / Limpieza', base: 46000, unitCost: 22000 },
        { id: 'estetica', label: 'Estética Dental', base: 145000, unitCost: 58000 },
        { id: 'ortodoncia', label: 'Ortodoncia 3D', base: 340000, unitCost: 115000 },
        { id: 'implantes', label: 'Implantología', base: 390000, unitCost: 210000 }
      ],
      rangeLabel: 'Piezas a tratar o etapas estimadas',
      rangeMin: 1,
      rangeMax: 6,
      rangeStep: 1,
      formatRange: (v) => `${v} ${v === 1 ? 'pieza / etapa' : 'piezas / etapas'}`,
      addon1Label: 'Incluir escaneo intraoral 3D y radiografía panorámica digital',
      addon2Label: 'Preferencia de turno vespertino o sábado por la mañana',
      defaultState: { g1: 'particular', g2: 'general', rangeVal: 1, addon1: true, addon2: false },
      calculate(est) {
        const g1 = this.g1Options.find((o) => o.id === est.g1) || this.g1Options[0];
        const g2 = this.g2Options.find((o) => o.id === est.g2) || this.g2Options[0];
        const extraUnits = Math.max(0, est.rangeVal - 1) * g2.unitCost;
        const scanCost = est.addon1 ? 38000 : 0;
        const rawTotal = (g2.base + extraUnits + scanCost) * g1.factor;
        const min = Math.round((rawTotal * 0.9) / 1000) * 1000;
        const max = Math.round((rawTotal * 1.12) / 1000) * 1000;

        const breakdown = [
          { k: `Especialidad (${g2.label})`, v: formatARS(g2.base) },
          { k: `Alcance (${est.rangeVal} u.)`, v: extraUnits > 0 ? `+ ${formatARS(extraUnits)}` : 'Base inicial' },
          { k: `Cobertura (${g1.label})`, v: g1.factor < 1 ? `Ahorro aprox. ${Math.round((1 - g1.factor) * 100)}%` : 'Arancel directo' }
        ];
        if (scanCost > 0) breakdown.push({ k: 'Escaneo 3D y panorámica', v: `+ ${formatARS(scanCost)}` });

        const deliverables = [
          'Evaluación clínica sin apuro con profesional matriculado',
          'Plan de tratamiento por etapas y financiación en cuotas',
          'Documentación lista para reintegro de prepaga'
        ];
        if (est.addon1) deliverables.push('Escaneo intraoral 3D y registro fotográfico incluido');

        return {
          min,
          max,
          unitNote: 'Referencia orientativa sujeta a diagnóstico presencial en consultorio.',
          breakdown,
          deliverables,
          summaryText: `Estimación odontológica (${g2.label}, ${g1.label}, ${est.rangeVal} piezas/etapas): ${formatARS(
            min
          )} a ${formatARS(max)}.`
        };
      }
    },
    booking: {
      kicker: 'Turnos online',
      title: 'Reservá tu turno en 3 simples pasos',
      lead: 'Elegí el motivo de visita, la franja disponible y confirmá tu turno en segundos.',
      types: [
        { label: 'Primera consulta y diagnóstico', meta: '45 min · Evaluación integral' },
        { label: 'Evaluación Ortodoncia Invisible', meta: '40 min · Con escaneo 3D' },
        { label: 'Consulta Implantología', meta: '45 min · Plan quirúrgico' },
        { label: 'Limpieza y Estética Dental', meta: '45 min · Profilaxis suave' }
      ],
      modalities: [
        { label: 'Presencial en consultorio (Recoleta)', meta: 'Av. Alvear · Planta baja' },
        { label: 'Pre-evaluación por videollamada', meta: 'Orientación inicial 20 min' }
      ],
      slots: ['09:00', '10:30', '14:00', '16:00', '18:00'],
      extraLabel: 'Obra social / Prepaga o Particular',
      extraPlaceholder: 'Ej: OSDE 310 / Swiss Medical / Particular'
    }
  },

  arquitectura: {
    id: 'arquitectura',
    theme: 'arquitectura',
    layout: 'arch',
    codePrefix: 'MO',
    brandMark: 'M+O',
    brandName: 'Méndez + Obra',
    brandSub: 'Arquitectura y Dirección de Obra · Buenos Aires',
    rubroLabel: 'Estudio de Arquitectura',
    navEstimatorLabel: 'Honorarios',
    navBookingLabel: 'Agendar reunión',
    heroKicker: 'Arquitectura, Proyecto y Obra · CABA y Zona Norte',
    heroTitle: 'Espacios honestos, documentación precisa y control real de obra.',
    heroLead:
      'Proyectamos viviendas unifamiliares, reformas integrales y locales comerciales cuidando luz natural, materialidad y presupuesto desde el primer croquis.',
    heroCtaPrimary: 'Estimar proyecto y obra',
    heroCtaSecondary: 'Agendar entrevista técnica',
    heroImage: '../assets/images/demos/inst-arquitectura.webp',
    heroImageAlt: 'Estudio de arquitectura Méndez + Obra con maquetas, hormigón visto y planos',
    heroCaption: 'Estudio Palermo · Legajo ejecutivo y dirección de obra',
    credentials: [
      { k: 'Superficie', v: '+42.000 m2 construidos' },
      { k: 'Matrícula', v: 'CPAU · Matrícula 28.410' },
      { k: 'Alcance', v: 'Proyecto, legajo y dirección' },
      { k: 'Presupuesto', v: 'Control semanal por etapas' }
    ],
    servicesKicker: 'Alcances del estudio',
    servicesTitle: 'Acompañamiento técnico de principio a fin.',
    servicesLead:
      'Cada encargo se documenta con precisión ejecutiva para cotizar gremios con transparencia y sostener la calidad en obra.',
    services: [
      {
        id: 'vivienda',
        code: '01',
        title: 'Vivienda Unifamiliar',
        desc: 'Proyecto completo de casa nueva en lote urbano o barrio cerrado, desde el estudio normativo hasta el legajo constructivo.',
        deliverables: [
          'Estudio de código urbanístico, orientación y asoleamiento',
          'Anteproyecto con plantas, cortes y visualizaciones 3D realistas',
          'Legajo ejecutivo de arquitectura, estructuras e instalaciones',
          'Pliego técnico y comparativa de presupuestos de constructoras'
        ],
        preset: { g1: 'vivienda', g2: 'proyecto_dir', rangeVal: 180, addon1: true, addon2: false },
        bookingType: 'Reunión de vivienda nueva'
      },
      {
        id: 'reformas',
        code: '02',
        title: 'Reformas Integrales',
        desc: 'Transformación de departamentos, PH y casas existentes optimizando circulación, luz natural e instalaciones.',
        deliverables: [
          'Relevamiento métrico y diagnóstico de instalaciones existentes',
          'Redistribución espacial, iluminación y carpinterías a medida',
          'Planos de demolición, albañilería y detalle de revestimientos',
          'Cronograma de obra y conducción semanal de gremios'
        ],
        preset: { g1: 'reforma', g2: 'proyecto_dir', rangeVal: 90, addon1: false, addon2: true },
        bookingType: 'Evaluación de reforma integral'
      },
      {
        id: 'locales',
        code: '03',
        title: 'Arquitectura Comercial',
        desc: 'Showrooms, gastronomía y oficinas donde la identidad espacial acompaña la operación y los plazos de apertura.',
        deliverables: [
          'Layout operativo de circulación, exhibición y guardado',
          'Diseño de fachada, iluminación escénica y señalética',
          'Documentación de mobiliario fijo y mostradores a medida',
          'Seguimiento de obra hasta la inauguración al público'
        ],
        preset: { g1: 'local', g2: 'proyecto', rangeVal: 110, addon1: true, addon2: true },
        bookingType: 'Proyecto de local comercial'
      },
      {
        id: 'direccion',
        code: '04',
        title: 'Dirección de Obra',
        desc: 'Conducción técnica presencial, control de terminaciones y validación de cada certificado de avance antes del pago.',
        deliverables: [
          'Plan secuencial de rubros y coordinación con contratistas',
          'Control semanal de calidad de materiales y ejecución',
          'Auditoría técnica de adicionales y certificaciones quincenales',
          'Minuta fotográfica semanal y recepción final de obra'
        ],
        preset: { g1: 'vivienda', g2: 'proyecto_dir', rangeVal: 160, addon1: false, addon2: false },
        bookingType: 'Asesoría de compra de lote / inmueble'
      }
    ],
    estimator: {
      kicker: 'Cálculo por m2 y alcance',
      title: 'Estimador de honorarios de arquitectura',
      lead: 'Indicá el tipo de intervención, la superficie aproximada y el alcance profesional para obtener una referencia inicial.',
      outputKicker: 'Honorarios estimados del encargo',
      g1Label: 'Tipo de intervención',
      g1Options: [
        { id: 'vivienda', label: 'Vivienda nueva', rateM2: 42000 },
        { id: 'reforma', label: 'Reforma integral', rateM2: 38000 },
        { id: 'local', label: 'Local / Oficina', rateM2: 45000 }
      ],
      g2Label: 'Alcance profesional',
      g2FourCols: false,
      g2Options: [
        { id: 'anteproyecto', label: 'Anteproyecto', mult: 0.45 },
        { id: 'proyecto', label: 'Proyecto ejecutivo', mult: 0.85 },
        { id: 'proyecto_dir', label: 'Proyecto + Dirección', mult: 1.3 }
      ],
      rangeLabel: 'Superficie aproximada a intervenir (m2)',
      rangeMin: 40,
      rangeMax: 350,
      rangeStep: 10,
      formatRange: (v) => `${v} m2`,
      addon1Label: 'Incluir gestión de planos y permisos municipales',
      addon2Label: 'Sumar diseño de interiorismo y mobiliario a medida',
      defaultState: { g1: 'vivienda', g2: 'proyecto_dir', rangeVal: 140, addon1: true, addon2: false },
      calculate(est) {
        const g1 = this.g1Options.find((o) => o.id === est.g1) || this.g1Options[0];
        const g2 = this.g2Options.find((o) => o.id === est.g2) || this.g2Options[0];
        const baseFees = est.rangeVal * g1.rateM2 * g2.mult;
        const permitsCost = est.addon1 ? 680000 : 0;
        const interiorCost = est.addon2 ? est.rangeVal * 9500 : 0;
        const total = baseFees + permitsCost + interiorCost;
        const min = Math.round((total * 0.9) / 10000) * 10000;
        const max = Math.round((total * 1.12) / 10000) * 10000;

        const breakdown = [
          { k: `${g1.label} (${est.rangeVal} m2)`, v: formatARS(est.rangeVal * g1.rateM2) },
          { k: `Alcance (${g2.label})`, v: `Factor x${g2.mult.toFixed(2)}` }
        ];
        if (permitsCost > 0) breakdown.push({ k: 'Planos y permisos', v: `+ ${formatARS(permitsCost)}` });
        if (interiorCost > 0) breakdown.push({ k: 'Interiorismo a medida', v: `+ ${formatARS(interiorCost)}` });

        const deliverables = [
          'Relevamiento, estudio normativo y anteproyecto con vistas 3D',
          'Legajo técnico completo para licitación de obra',
          'Pagos escalonados por entrega de cada etapa'
        ];
        if (est.g2 === 'proyecto_dir') deliverables.push('Dirección técnica con visitas semanales y certificaciones');

        return {
          min,
          max,
          unitNote: 'Honorarios profesionales orientativos por todo el encargo (no incluye materiales ni mano de obra).',
          breakdown,
          deliverables,
          summaryText: `Estimación arquitectura (${g1.label}, ${est.rangeVal} m2, ${g2.label}): ${formatARS(
            min
          )} a ${formatARS(max)}.`
        };
      }
    },
    booking: {
      kicker: 'Entrevista de proyecto',
      title: 'Agendá tu entrevista técnica inicial',
      lead: 'Contanos sobre tu lote, inmueble o local. Revisamos factibilidad, plazos y alcance sin compromiso.',
      types: [
        { label: 'Reunión de vivienda nueva', meta: '50 min · Factibilidad y programa' },
        { label: 'Evaluación de reforma integral', meta: '45 min · Planos y presupuesto' },
        { label: 'Proyecto de local comercial', meta: '45 min · Plazos de apertura' },
        { label: 'Asesoría de compra de lote / inmueble', meta: '40 min · Viabilidad previa' }
      ],
      modalities: [
        { label: 'Presencial en estudio (Palermo)', meta: 'Mesa de planos y materiales' },
        { label: 'Videollamada con planos en pantalla', meta: 'Google Meet' }
      ],
      slots: ['09:30', '11:30', '14:30', '16:00', '17:30'],
      extraLabel: 'Ubicación del lote o inmueble',
      extraPlaceholder: 'Ej: Tigre / Belgrano / Olivos (aprox. 140 m2)'
    }
  },

  juridico: {
    id: 'juridico',
    theme: 'juridico',
    layout: 'editorial',
    codePrefix: 'RS',
    brandMark: 'R&S',
    brandName: 'Ríos & Socios',
    brandSub: 'Estudio Jurídico · Derecho Empresario y Contractual',
    rubroLabel: 'Estudio Jurídico',
    navEstimatorLabel: 'Honorarios',
    navBookingLabel: 'Agendar consulta',
    heroKicker: 'Abogados · Buenos Aires y Jurisdicción Federal',
    heroTitle: 'Criterio jurídico preventivo para proteger acuerdos, marcas y patrimonio.',
    heroLead:
      'Asesoramos a socios, pymes y empresas consolidadas en derecho societario, contratos comerciales, laboral preventivo y propiedad intelectual con estricta confidencialidad.',
    heroCtaPrimary: 'Estimar honorarios legales',
    heroCtaSecondary: 'Reservar entrevista confidencial',
    heroImage: '../assets/images/demos/inst-juridico.webp',
    heroImageAlt: 'Despacho jurídico sobrio de Ríos & Socios con biblioteca y madera noble',
    heroCaption: 'Despacho Tribunales · Entrevistas confidenciales con acuerdo NDA',
    credentials: [
      { k: 'Matriculación', v: 'CPACF · Tomo 104 Folio 812' },
      { k: 'Experiencia', v: '+18 años en derecho empresario' },
      { k: 'Enfoque', v: 'Prevención y resolución ágil' },
      { k: 'Confidencialidad', v: 'Acuerdo NDA disponible al inicio' }
    ],
    servicesKicker: 'Índice de prácticas',
    servicesTitle: 'Asesoramiento especializado para empresas y patrimonio.',
    servicesLead:
      'Cada consulta entrega un mapa concreto de riesgos, alternativas prácticas y presupuesto cerrado por escrito.',
    services: [
      {
        id: 'societario',
        roman: 'I',
        code: 'Práctica I',
        title: 'Derecho Societario y Gobierno',
        desc: 'Constitución de SRL, SA y SAS, pactos entre socios, reformas estatutarias y ordenamiento de libros ante IGJ / DPPJ.',
        deliverables: [
          'Constitución e inscripción societaria integral',
          'Acuerdos de socios (vesting, valuación y salidas)',
          'Compraventa de paquetes accionarios y cesión de cuotas'
        ],
        preset: { g1: 'pyme', g2: 'societario', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Consulta Derecho Societario'
      },
      {
        id: 'contratos',
        roman: 'II',
        code: 'Práctica II',
        title: 'Contratos Comerciales y Tech',
        desc: 'Redacción y revisión línea por línea de contratos B2B, licencias de software, distribución y locaciones comerciales.',
        deliverables: [
          'Contratos de servicios, SLA y desarrollo a medida',
          'Revisión de acuerdos recibidos de grandes clientes',
          'Términos, condiciones y políticas de privacidad'
        ],
        preset: { g1: 'pyme', g2: 'contratos', rangeVal: 3, addon1: false, addon2: true },
        bookingType: 'Redacción o revisión de contratos'
      },
      {
        id: 'laboral',
        roman: 'III',
        code: 'Práctica III',
        title: 'Laboral Preventivo Empresas',
        desc: 'Auditoría de legajos, esquema de contrataciones, desvinculaciones ordenadas y representación en audiencias SECLO.',
        deliverables: [
          'Auditoría preventiva de modalidades de contratación',
          'Acuerdos espontáneos y representación ante SECLO',
          'Contestación de telegramas e intimaciones laborales'
        ],
        preset: { g1: 'empresa', g2: 'laboral', rangeVal: 4, addon1: true, addon2: false },
        bookingType: 'Asesoramiento Laboral Preventivo'
      },
      {
        id: 'propiedad',
        roman: 'IV',
        code: 'Práctica IV',
        title: 'Marcas y Propiedad Intelectual',
        desc: 'Búsqueda de antecedentes, registro de marcas ante INPI, custodia por 10 años y protección de software y activos digitales.',
        deliverables: [
          'Búsqueda de viabilidad en clases de Niza',
          'Registro y custodia marcaria completa ante INPI',
          'Cesiones de derechos de autor y defensa ante copias'
        ],
        preset: { g1: 'particular', g2: 'propiedad', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Registro de Marca y Propiedad Intelectual'
      }
    ],
    estimator: {
      kicker: 'Previsibilidad en honorarios',
      title: 'Estimador orientativo de honorarios legales',
      lead: 'Indicá tu perfil, área de práctica y alcance para ver una referencia antes de coordinar la entrevista.',
      outputKicker: 'Honorarios legales orientativos',
      g1Label: 'Perfil del solicitante',
      g1Options: [
        { id: 'particular', label: 'Particular / Prof.', factor: 0.85 },
        { id: 'pyme', label: 'Pyme / Startup', factor: 1.0 },
        { id: 'empresa', label: 'Empresa consolidada', factor: 1.35 }
      ],
      g2Label: 'Área de práctica',
      g2FourCols: true,
      g2Options: [
        { id: 'contratos', label: 'Contratos', base: 145000, unitCost: 52000 },
        { id: 'societario', label: 'Societario', base: 240000, unitCost: 68000 },
        { id: 'laboral', label: 'Laboral', base: 175000, unitCost: 55000 },
        { id: 'propiedad', label: 'Marcas y PI', base: 130000, unitCost: 48000 }
      ],
      rangeLabel: 'Documentos, clases o frentes activos a cubrir',
      rangeMin: 1,
      rangeMax: 8,
      rangeStep: 1,
      formatRange: (v) => `${v} ${v === 1 ? 'documento / frente' : 'documentos / frentes'}`,
      addon1Label: 'Modalidad abono preventivo mensual (-12% sobre gestión puntual)',
      addon2Label: 'Entrega prioritaria en 48 h hábiles',
      defaultState: { g1: 'pyme', g2: 'contratos', rangeVal: 2, addon1: false, addon2: false },
      calculate(est) {
        const g1 = this.g1Options.find((o) => o.id === est.g1) || this.g1Options[0];
        const g2 = this.g2Options.find((o) => o.id === est.g2) || this.g2Options[0];
        const base = (g2.base + Math.max(0, est.rangeVal - 1) * g2.unitCost) * g1.factor;
        const modalityAdjusted = est.addon1 ? base * 0.88 : base;
        const urgencyCost = est.addon2 ? 65000 : 0;
        const total = modalityAdjusted + urgencyCost;
        const min = Math.round((total * 0.9) / 1000) * 1000;
        const max = Math.round((total * 1.12) / 1000) * 1000;

        const breakdown = [
          { k: `Área ${g2.label} (${g1.label})`, v: formatARS(g2.base * g1.factor) },
          {
            k: `Alcance (${est.rangeVal} ${est.rangeVal === 1 ? 'ítem' : 'ítems'})`,
            v: est.rangeVal > 1 ? `+ ${formatARS((est.rangeVal - 1) * g2.unitCost * g1.factor)}` : 'Base única'
          },
          { k: 'Modalidad', v: est.addon1 ? 'Abono mensual (-12%)' : 'Gestión puntual' }
        ];
        if (urgencyCost > 0) breakdown.push({ k: 'Prioridad 48 h', v: `+ ${formatARS(urgencyCost)}` });

        const deliverables = [
          'Entrevista confidencial con socio del área correspondiente',
          'Diagnóstico jurídico escrito con mapa de riesgos',
          'Propuesta cerrada de honorarios y plazos por escrito'
        ];
        if (est.addon1) deliverables.push('Consultas preventivas mensuales y revisión continua de contratos');

        return {
          min,
          max,
          unitNote: est.addon1
            ? 'Referencia mensual de abono preventivo en ARS (no incluye tasas oficiales ni sellados).'
            : 'Referencia orientativa por gestión puntual (no incluye tasas de IGJ, INPI ni sellados).',
          breakdown,
          deliverables,
          summaryText: `Estimación legal (${g2.label}, ${g1.label}, ${est.rangeVal} ítems): ${formatARS(
            min
          )} a ${formatARS(max)}.`
        };
      }
    },
    booking: {
      kicker: 'Entrevista confidencial',
      title: 'Coordiná tu consulta legal en 3 pasos',
      lead: 'Seleccioná el área, el horario que prefieras y recibí confirmación inmediata con estricta reserva.',
      types: [
        { label: 'Consulta Derecho Societario', meta: '45 min · Con socio societario' },
        { label: 'Redacción o revisión de contratos', meta: '40 min · Revisión preliminar' },
        { label: 'Asesoramiento Laboral Preventivo', meta: '40 min · Empresas y RRHH' },
        { label: 'Registro de Marca y Propiedad Intelectual', meta: '30 min · Viabilidad INPI' }
      ],
      modalities: [
        { label: 'Videollamada confidencial', meta: 'Enlace privado encriptado' },
        { label: 'Presencial en despacho (Tribunales)', meta: 'Sala privada · CABA' }
      ],
      slots: ['09:30', '11:00', '14:30', '16:00', '17:30'],
      extraLabel: 'Empresa / Parte involucrada (opcional)',
      extraPlaceholder: 'Ej: SRL en constitución / Marca comercial'
    }
  }
});
