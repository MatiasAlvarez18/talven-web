/**
 * Controlador interactivo del sitio institucional adaptable por rubro (Demo Web 02 — TALVEN).
 * Adapta de forma integral el formato visual por profesión (Fintech Advisory, Clínica Bento,
 * Estudio Editorial Split y Firma Jurídica Dark-Prestige), estimador con cifras rodantes animadas
 * y asistente de reserva en 3 pasos con confirmación SVG y envío por WhatsApp.
 */

import { loadDemoState, resetDemoState, saveDemoState } from './storage.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_institucional_rubro_v3_';
const ACTIVE_RUBRO_KEY = 'web_institucional_active_rubro_v3';
const DEFAULT_RUBRO_ID = 'contable';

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

/**
 * Devuelve un SVG minimalista para las tarjetas bento de especialidades odontológicas.
 */
function getClinicIconSvg(index) {
  const icons = [
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L19 6.5V12.5C19 16.8 15.8 20.1 12 21C8.2 20.1 5 16.8 5 12.5V6.5L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.5 12L11.2 13.7L14.8 10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="6" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 12H15.5M12 8.5V15.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.7"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5L14.2 9.4L20.2 11.5L14.2 13.6L12 19.5L9.8 13.6L3.8 11.5L9.8 9.4L12 3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
  ];
  return icons[index % icons.length];
}

export const RUBRO_PROFILES = Object.freeze({
  contable: {
    id: 'contable',
    theme: 'contable',
    layout: 'fintech',
    codePrefix: 'EVA',
    brandMark: 'EVA',
    brandName: 'Estudio Vera & Asociados',
    brandSub: 'Estudio Contable y Fiscal · CABA y GBA',
    rubroLabel: 'Estudio Contable y Fiscal',
    navEstimatorLabel: 'Estimador de abono',
    navBookingLabel: 'Reservar consulta',
    heroEyebrow: 'Asesoría Contable y Fiscal · CABA y GBA',
    heroTitle: 'Orden contable y previsibilidad fiscal para tomar mejores decisiones.',
    heroLead:
      'Acompañamos a profesionales independientes, pymes y sociedades con liquidación mensual clara, alertas tempranas de vencimientos y tableros comprensibles.',
    heroCtaPrimary: 'Estimar abono mensual',
    heroCtaSecondary: 'Reservar consulta online',
    heroImage: '../assets/images/demos/inst-contable.jpg',
    heroImageAlt: 'Sala ejecutiva moderna de Estudio Vera & Asociados con documentación financiera',
    credentials: [
      { k: 'Trayectoria', v: '+14 años en pymes y servicios' },
      { k: 'Matriculación', v: 'CPCECABA · Tomo 392' },
      { k: 'Respuesta', v: 'Menos de 24 h hábiles' },
      { k: 'Atención', v: 'Presencial CABA y virtual' }
    ],
    servicesEyebrow: 'Áreas de práctica',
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
      eyebrow: 'Honorarios transparentes',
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
          { k: `Base ${g1.label}`, v: formatArs(g1.base) },
          { k: `Comprobantes (${g2.label})`, v: g2.add > 0 ? `+ ${formatArs(g2.add)}` : 'Incluido' },
          { k: 'Nómina y F.931', v: payrollCost > 0 ? `+ ${formatArs(payrollCost)}` : 'Sin nómina' }
        ];
        if (addon1Cost > 0) breakdown.push({ k: 'Convenio Multilateral', v: `+ ${formatArs(addon1Cost)}` });
        if (addon2Cost > 0) breakdown.push({ k: 'Tablero mensual', v: `+ ${formatArs(addon2Cost)}` });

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
          summaryText: `Estimación contable (${g1.label}, ${g2.label} comp./mes, ${est.rangeVal} empleados): ${formatArs(
            min
          )} a ${formatArs(max)} / mes.`
        };
      }
    },
    booking: {
      eyebrow: 'Agenda de diagnóstico',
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
    layout: 'bento',
    codePrefix: 'CDA',
    brandMark: 'CDA',
    brandName: 'Centro Dental Alvear',
    brandSub: 'Odontología Digital · Recoleta, CABA',
    rubroLabel: 'Consultorio Odontológico',
    navEstimatorLabel: 'Presupuesto',
    navBookingLabel: 'Pedir turno online',
    heroEyebrow: 'Clínica Odontológica Digital · Recoleta',
    heroTitle: 'Odontología serena, precisa y diagnóstico 3D desde la primera visita.',
    heroLead:
      'Combinamos prevención, ortodoncia invisible e implantología guiada con escáner intraoral sin moldes molestos. Pedí tu turno en menos de un minuto.',
    heroCtaPrimary: 'Estimar tratamiento',
    heroCtaSecondary: 'Pedir turno online',
    heroImage: '../assets/images/demos/inst-salud.jpg',
    heroImageAlt: 'Consultorio odontológico luminoso y moderno de Centro Dental Alvear',
    credentials: [
      { k: 'Equipo clínico', v: '6 especialistas matriculados' },
      { k: 'Tecnología', v: 'Escáner intraoral 3D propio' },
      { k: 'Puntualidad', v: 'Turnos programados sin espera' },
      { k: 'Coberturas', v: 'OSDE, Swiss Medical y Particular' }
    ],
    servicesEyebrow: 'Especialidades clínicas',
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
      eyebrow: 'Orientación de aranceles',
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
          { k: `Especialidad (${g2.label})`, v: formatArs(g2.base) },
          { k: `Alcance (${est.rangeVal} u.)`, v: extraUnits > 0 ? `+ ${formatArs(extraUnits)}` : 'Base inicial' },
          { k: `Cobertura (${g1.label})`, v: g1.factor < 1 ? `Ahorro aprox. ${Math.round((1 - g1.factor) * 100)}%` : 'Arancel directo' }
        ];
        if (scanCost > 0) breakdown.push({ k: 'Escaneo 3D y panorámica', v: `+ ${formatArs(scanCost)}` });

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
          summaryText: `Estimación odontológica (${g2.label}, ${g1.label}, ${est.rangeVal} piezas/etapas): ${formatArs(
            min
          )} a ${formatArs(max)}.`
        };
      }
    },
    booking: {
      eyebrow: 'Turnos online',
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
    layout: 'split',
    codePrefix: 'MO',
    brandMark: 'M+O',
    brandName: 'Méndez + Obra',
    brandSub: 'Arquitectura y Dirección de Obra · Buenos Aires',
    rubroLabel: 'Estudio de Arquitectura',
    navEstimatorLabel: 'Honorarios',
    navBookingLabel: 'Agendar reunión',
    heroEyebrow: 'Arquitectura, Proyecto y Obra · CABA y Zona Norte',
    heroTitle: 'Espacios honestos, documentación precisa y control real de obra.',
    heroLead:
      'Proyectamos viviendas unifamiliares, reformas integrales y locales comerciales cuidando luz natural, materialidad y presupuesto desde el primer croquis.',
    heroCtaPrimary: 'Estimar proyecto y obra',
    heroCtaSecondary: 'Agendar entrevista técnica',
    heroImage: '../assets/images/demos/inst-arquitectura.jpg',
    heroImageAlt: 'Estudio de arquitectura Méndez + Obra con maquetas, hormigón visto y planos',
    credentials: [
      { k: 'Superficie', v: '+42.000 m2 construidos' },
      { k: 'Matrícula', v: 'CPAU · Matrícula 28.410' },
      { k: 'Alcance', v: 'Proyecto, legajo y dirección' },
      { k: 'Presupuesto', v: 'Control semanal por etapas' }
    ],
    servicesEyebrow: 'Alcances del estudio',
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
      eyebrow: 'Cálculo por m2 y alcance',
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
          { k: `${g1.label} (${est.rangeVal} m2)`, v: formatArs(est.rangeVal * g1.rateM2) },
          { k: `Alcance (${g2.label})`, v: `Factor x${g2.mult.toFixed(2)}` }
        ];
        if (permitsCost > 0) breakdown.push({ k: 'Planos y permisos', v: `+ ${formatArs(permitsCost)}` });
        if (interiorCost > 0) breakdown.push({ k: 'Interiorismo a medida', v: `+ ${formatArs(interiorCost)}` });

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
          summaryText: `Estimación arquitectura (${g1.label}, ${est.rangeVal} m2, ${g2.label}): ${formatArs(
            min
          )} a ${formatArs(max)}.`
        };
      }
    },
    booking: {
      eyebrow: 'Entrevista de proyecto',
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
    layout: 'prestige',
    codePrefix: 'RS',
    brandMark: 'R&S',
    brandName: 'Ríos & Socios',
    brandSub: 'Estudio Jurídico · Derecho Empresario y Contractual',
    rubroLabel: 'Estudio Jurídico',
    navEstimatorLabel: 'Honorarios',
    navBookingLabel: 'Agendar consulta',
    heroEyebrow: 'Abogados · Buenos Aires y Jurisdicción Federal',
    heroTitle: 'Criterio jurídico preventivo para proteger acuerdos, marcas y patrimonio.',
    heroLead:
      'Asesoramos a socios, pymes y empresas consolidadas en derecho societario, contratos comerciales, laboral preventivo y propiedad intelectual con estricta confidencialidad.',
    heroCtaPrimary: 'Estimar honorarios legales',
    heroCtaSecondary: 'Reservar entrevista confidencial',
    heroImage: '../assets/images/demos/inst-juridico.jpg',
    heroImageAlt: 'Despacho jurídico sobrio de Ríos & Socios con biblioteca y madera noble',
    credentials: [
      { k: 'Matriculación', v: 'CPACF · Tomo 104 Folio 812' },
      { k: 'Experiencia', v: '+18 años en derecho empresario' },
      { k: 'Enfoque', v: 'Prevención y resolución ágil' },
      { k: 'Confidencialidad', v: 'Acuerdo NDA disponible al inicio' }
    ],
    servicesEyebrow: 'Prácticas legales',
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
      eyebrow: 'Previsibilidad en honorarios',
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
          { k: `Área ${g2.label} (${g1.label})`, v: formatArs(g2.base * g1.factor) },
          {
            k: `Alcance (${est.rangeVal} ${est.rangeVal === 1 ? 'ítem' : 'ítems'})`,
            v: est.rangeVal > 1 ? `+ ${formatArs((est.rangeVal - 1) * g2.unitCost * g1.factor)}` : 'Base única'
          },
          { k: 'Modalidad', v: est.addon1 ? 'Abono mensual (-12%)' : 'Gestión puntual' }
        ];
        if (urgencyCost > 0) breakdown.push({ k: 'Prioridad 48 h', v: `+ ${formatArs(urgencyCost)}` });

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
          summaryText: `Estimación legal (${g2.label}, ${g1.label}, ${est.rangeVal} ítems): ${formatArs(
            min
          )} a ${formatArs(max)}.`
        };
      }
    },
    booking: {
      eyebrow: 'Entrevista confidencial',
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

const state = {
  rubroId: DEFAULT_RUBRO_ID,
  estimator: { g1: '', g2: '', rangeVal: 0, addon1: false, addon2: false },
  wizardStep: 1,
  booking: {
    type: '',
    modality: '',
    dateKey: '',
    dateLabel: '',
    slot: ''
  },
  bookings: [],
  lastReceipt: null
};

let toastTimer = null;
let activeHeroSlot = 'a';
let priceAnimFrame = null;
let displayedMin = 0;
let displayedMax = 0;
let upcomingDaysCache = [];

function getActiveProfile() {
  return RUBRO_PROFILES[state.rubroId] || RUBRO_PROFILES[DEFAULT_RUBRO_ID];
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
 * Genera los próximos 5 días hábiles (lunes a viernes) a partir de mañana en formato argentino.
 *
 * Precondiciones:
 * - El reloj del navegador es válido.
 *
 * Postcondiciones:
 * - Devuelve un arreglo de 5 objetos `{ key, weekday, dayNum, monthShort, fullLabel }`.
 */
function generateUpcomingBusinessDays(count = 5) {
  const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const days = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow === 0 || dow === 6) continue;
    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    days.push({
      key: `${yyyy}-${mm}-${dd}`,
      weekday: weekdays[dow],
      dayNum: dd,
      monthShort: months[cursor.getMonth()],
      fullLabel: `${weekdays[dow]} ${dd} ${months[cursor.getMonth()]}`
    });
  }

  return days;
}

/**
 * Anima de forma suave y progresiva el rango de precios del estimador (rolling numbers).
 *
 * Precondiciones:
 * - `targetMin` y `targetMax` son números no negativos; existe `#est-price-range` en el DOM.
 *
 * Postcondiciones:
 * - Interpola visualmente los valores desde la cifra previa hasta el nuevo rango en ~360 ms.
 */
function animatePriceRange(targetMin, targetMax, immediate = false) {
  const el = document.getElementById('est-price-range');
  if (!el) return;

  if (priceAnimFrame) {
    window.cancelAnimationFrame(priceAnimFrame);
    priceAnimFrame = null;
  }

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (immediate || prefersReduced || (displayedMin === 0 && displayedMax === 0)) {
    displayedMin = targetMin;
    displayedMax = targetMax;
    el.textContent = `${formatArs(targetMin)} – ${formatArs(targetMax)}`;
    return;
  }

  const startMin = displayedMin;
  const startMax = displayedMax;
  const duration = 360;
  const startTime = performance.now();

  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const curMin = Math.round((startMin + (targetMin - startMin) * eased) / 500) * 500;
    const curMax = Math.round((startMax + (targetMax - startMax) * eased) / 500) * 500;
    displayedMin = progress >= 1 ? targetMin : curMin;
    displayedMax = progress >= 1 ? targetMax : curMax;
    el.textContent = `${formatArs(displayedMin)} – ${formatArs(displayedMax)}`;

    if (progress < 1) {
      priceAnimFrame = window.requestAnimationFrame(step);
    } else {
      priceAnimFrame = null;
    }
  };

  priceAnimFrame = window.requestAnimationFrame(step);
}

/**
 * Realiza un crossfade suave entre las capas fotográficas del hero institucional.
 *
 * Precondiciones:
 * - Existen `#inst-hero-photo-a` y `#inst-hero-photo-b` en el DOM.
 *
 * Postcondiciones:
 * - Muestra la fotografía real del rubro activo sin saltos visuales.
 */
function transitionHeroPhoto(imageSrc, imageAlt) {
  const imgA = document.getElementById('inst-hero-photo-a');
  const imgB = document.getElementById('inst-hero-photo-b');
  if (!imgA || !imgB) return;

  const currentImg = activeHeroSlot === 'a' ? imgA : imgB;
  const nextImg = activeHeroSlot === 'a' ? imgB : imgA;

  if (currentImg.getAttribute('src') === imageSrc) {
    currentImg.alt = imageAlt;
    currentImg.classList.add('is-active');
    nextImg.classList.remove('is-active');
    return;
  }

  nextImg.src = imageSrc;
  nextImg.alt = imageAlt;

  const activate = () => {
    nextImg.classList.add('is-active');
    currentImg.classList.remove('is-active');
    activeHeroSlot = activeHeroSlot === 'a' ? 'b' : 'a';
  };

  if (nextImg.complete) {
    activate();
  } else {
    nextImg.addEventListener('load', activate, { once: true });
    nextImg.addEventListener('error', activate, { once: true });
  }
}

/**
 * Carga las reservas persistidas del rubro profesional desde localStorage.
 *
 * Precondiciones:
 * - `rubroId` existe en `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Actualiza `state.bookings` con la lista validada del rubro activo.
 */
function loadRubroBookings(rubroId) {
  const saved = loadDemoState(STORAGE_PREFIX + rubroId, () => ({ bookings: [] }));
  state.bookings = Array.isArray(saved.bookings) ? saved.bookings : [];
}

/**
 * Guarda las reservas actuales del rubro profesional en localStorage.
 */
function persistRubroBookings() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, { bookings: state.bookings });
}

/**
 * Renderiza la identidad, barra interna, hero full-bleed y trust strip del rubro activo.
 */
function renderIdentity() {
  const profile = getActiveProfile();
  const stage = document.getElementById('site-stage');
  if (stage) stage.setAttribute('data-theme', profile.theme);

  document.title = `${profile.brandName} — ${profile.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('inst-brand-mark', profile.brandMark);
  setText('inst-brand-name', profile.brandName);
  setText('inst-brand-sub', profile.brandSub);
  setText('nav-estimator-link', profile.navEstimatorLabel);
  setText('nav-booking-link', profile.navBookingLabel);

  setText('hero-eyebrow', profile.heroEyebrow);
  setText('hero-title', profile.heroTitle);
  setText('hero-lead', profile.heroLead);
  setText('hero-cta-primary', profile.heroCtaPrimary);
  setText('hero-cta-secondary', profile.heroCtaSecondary);

  setText('services-eyebrow', profile.servicesEyebrow);
  setText('services-title', profile.servicesTitle);
  setText('services-lead', profile.servicesLead);

  setText('estimator-eyebrow', profile.estimator.eyebrow);
  setText('estimator-title', profile.estimator.title);
  setText('estimator-lead', profile.estimator.lead);
  setText('est-output-kicker', profile.estimator.outputKicker);

  setText('booking-eyebrow', profile.booking.eyebrow);
  setText('booking-title', profile.booking.title);
  setText('booking-lead', profile.booking.lead);
  setText('client-extra-label', profile.booking.extraLabel);

  const extraInput = document.getElementById('client-extra');
  if (extraInput) extraInput.placeholder = profile.booking.extraPlaceholder;

  transitionHeroPhoto(profile.heroImage, profile.heroImageAlt);

  const trustStrip = document.getElementById('hero-trust-strip');
  if (trustStrip) {
    trustStrip.innerHTML = profile.credentials
      .map(
        (cred) => `
        <div class="trust-strip__item">
          <div class="trust-strip__k">${escapeHtml(cred.k)}</div>
          <div class="trust-strip__v">${escapeHtml(cred.v)}</div>
        </div>
      `
      )
      .join('');
  }

  const footerBrand = document.getElementById('inst-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(
      profile.brandName
    )}</strong> — Firma profesional ficticia (${escapeHtml(
      profile.rubroLabel
    )}). Cambiá el rubro desde la barra superior para ver una arquitectura y estética completamente distintas.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo institucional con el ejemplo "${profile.brandName}" (${profile.rubroLabel}) y quiero una web así para mi estudio o consultorio.`
      )
    );
  }
}

/**
 * Renderiza la sección de servicios utilizando una arquitectura visual distinta para cada profesión.
 *
 * Precondiciones:
 * - Existe `#services-showcase` en el DOM y `profile.layout` es `'bento' | 'split' | 'fintech' | 'prestige'`.
 *
 * Postcondiciones:
 * - Inyecta el layout específico de la profesión con botones que precargan el estimador o la reserva.
 */
function renderServicesShowcase() {
  const container = document.getElementById('services-showcase');
  if (!container) return;

  const profile = getActiveProfile();

  if (profile.layout === 'bento') {
    container.innerHTML = `
      <div class="services-bento">
        ${profile.services
          .map(
            (svc, idx) => `
            <article class="bento-svc-card">
              <div class="bento-svc-card__top">
                <span class="bento-svc-card__icon">${getClinicIconSvg(idx)}</span>
                <span class="bento-svc-card__code">${escapeHtml(svc.code)}</span>
              </div>
              <h3 class="bento-svc-card__title">${escapeHtml(svc.title)}</h3>
              <p class="bento-svc-card__desc">${escapeHtml(svc.desc)}</p>
              <div class="svc-chips">
                ${svc.deliverables.map((d) => `<span class="svc-chip">${escapeHtml(d)}</span>`).join('')}
              </div>
              <div class="svc-card-actions">
                <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                  Estimar valor
                </button>
                <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                  Pedir turno
                </button>
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (profile.layout === 'split') {
    container.innerHTML = `
      <div class="services-split">
        ${profile.services
          .map(
            (svc, idx) => `
            <article class="split-svc-row ${idx % 2 === 1 ? 'split-svc-row--dark' : ''}">
              <div>
                <div class="split-svc-row__num">${escapeHtml(svc.code)}</div>
                <h3 class="split-svc-row__title">${escapeHtml(svc.title)}</h3>
                <p class="split-svc-row__desc">${escapeHtml(svc.desc)}</p>
                <div class="svc-card-actions" style="margin-top: 1.4rem">
                  <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                    Calcular por m2
                  </button>
                  <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                    Agendar entrevista
                  </button>
                </div>
              </div>
              <div>
                <ul class="split-svc-list">
                  ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
                </ul>
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (profile.layout === 'prestige') {
    container.innerHTML = `
      <div class="services-prestige">
        ${profile.services
          .map(
            (svc) => `
            <article class="prestige-svc-card">
              <div style="display: flex; justify-content: space-between; align-items: baseline">
                <span class="prestige-svc-card__roman">${escapeHtml(svc.roman)}</span>
                <span class="inst-field__label">${escapeHtml(svc.code)}</span>
              </div>
              <h3 class="prestige-svc-card__title">${escapeHtml(svc.title)}</h3>
              <p class="bento-svc-card__desc">${escapeHtml(svc.desc)}</p>
              <ul class="split-svc-list" style="margin-top: 0.25rem">
                ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
              </ul>
              <div class="svc-card-actions">
                <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                  Estimar honorarios
                </button>
                <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                  Solicitar entrevista
                </button>
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  // Default: Contable Fintech Advisory
  container.innerHTML = `
    <div class="services-fintech">
      ${profile.services
        .map(
          (svc) => `
          <article class="fintech-svc-card">
            <div class="fintech-svc-card__meta">
              <span class="inst-field__label">${escapeHtml(svc.code)}</span>
              <span class="fintech-pill">${escapeHtml(svc.badge || 'Plan activo')}</span>
            </div>
            <h3 class="bento-svc-card__title">${escapeHtml(svc.title)}</h3>
            <p class="bento-svc-card__desc">${escapeHtml(svc.desc)}</p>
            <ul class="split-svc-list">
              ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
            </ul>
            <div class="svc-card-actions">
              <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                Simular en estimador
              </button>
              <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                Consultar área
              </button>
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;
}

/**
 * Renderiza los controles del estimador y actualiza el panel de cálculo en tiempo real.
 *
 * Precondiciones:
 * - `state.estimator` contiene valores compatibles con el perfil activo.
 *
 * Postcondiciones:
 * - Actualiza botones segmentados, slider, desglose, entregables y dispara `animatePriceRange`.
 */
function renderEstimator(immediatePrice = false) {
  const profile = getActiveProfile();
  const cfg = profile.estimator;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('est-g1-label', cfg.g1Label);
  setText('est-g2-label', cfg.g2Label);
  setText('est-range-label', cfg.rangeLabel);
  setText('est-addon-1-text', cfg.addon1Label);
  setText('est-addon-2-text', cfg.addon2Label);

  const g1Wrap = document.getElementById('est-g1-buttons');
  if (g1Wrap) {
    g1Wrap.innerHTML = cfg.g1Options
      .map(
        (opt) => `
        <button
          type="button"
          class="seg-btn ${state.estimator.g1 === opt.id ? 'is-active' : ''}"
          data-est-g1="${escapeHtml(opt.id)}"
        >
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');
  }

  const g2Wrap = document.getElementById('est-g2-buttons');
  if (g2Wrap) {
    g2Wrap.classList.toggle('segmented-group--four', Boolean(cfg.g2FourCols));
    g2Wrap.innerHTML = cfg.g2Options
      .map(
        (opt) => `
        <button
          type="button"
          class="seg-btn ${state.estimator.g2 === opt.id ? 'is-active' : ''}"
          data-est-g2="${escapeHtml(opt.id)}"
        >
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');
  }

  const rangeInput = document.getElementById('est-range-input');
  const rangeBadge = document.getElementById('est-range-badge');
  if (rangeInput) {
    rangeInput.min = String(cfg.rangeMin);
    rangeInput.max = String(cfg.rangeMax);
    rangeInput.step = String(cfg.rangeStep);
    rangeInput.value = String(state.estimator.rangeVal);
  }
  if (rangeBadge) rangeBadge.textContent = cfg.formatRange(state.estimator.rangeVal);

  const addon1 = document.getElementById('est-addon-1');
  const addon2 = document.getElementById('est-addon-2');
  if (addon1) addon1.checked = Boolean(state.estimator.addon1);
  if (addon2) addon2.checked = Boolean(state.estimator.addon2);

  const result = cfg.calculate(state.estimator);
  animatePriceRange(result.min, result.max, immediatePrice);

  setText('est-price-note', result.unitNote);

  const breakdownEl = document.getElementById('est-breakdown');
  if (breakdownEl) {
    breakdownEl.innerHTML = result.breakdown
      .map(
        (row) => `
        <div class="estimator-breakdown__row">
          <span>${escapeHtml(row.k)}</span>
          <strong>${escapeHtml(row.v)}</strong>
        </div>
      `
      )
      .join('');
  }

  const deliverablesEl = document.getElementById('est-deliverables');
  if (deliverablesEl) {
    deliverablesEl.innerHTML = result.deliverables.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  }
}

/**
 * Cambia el paso visible del asistente de reserva con animación direccional y actualiza el progreso.
 *
 * Precondiciones:
 * - `targetStep` es `1`, `2`, `3` o `'done'`.
 *
 * Postcondiciones:
 * - Oculta paneles inactivos, aplica animación de deslizamiento y actualiza el indicador visual superior.
 */
function setWizardStep(targetStep, direction = 'next') {
  state.wizardStep = targetStep;

  const panels = {
    1: document.getElementById('wizard-panel-1'),
    2: document.getElementById('wizard-panel-2'),
    3: document.getElementById('wizard-panel-3'),
    done: document.getElementById('wizard-panel-done')
  };

  Object.entries(panels).forEach(([key, panel]) => {
    if (!panel) return;
    const isTarget = String(targetStep) === key;
    panel.hidden = !isTarget;
    panel.classList.remove('is-slide-next', 'is-slide-prev');
    if (isTarget) {
      void panel.offsetWidth;
      panel.classList.add(direction === 'prev' ? 'is-slide-prev' : 'is-slide-next');
    }
  });

  const fill = document.getElementById('wizard-progress-fill');
  if (fill) {
    const pct = targetStep === 1 ? 33.33 : targetStep === 2 ? 66.66 : 100;
    fill.style.width = `${pct}%`;
  }

  const numericStep = targetStep === 'done' ? 4 : Number(targetStep);
  [1, 2, 3].forEach((stepNum) => {
    const dot = document.getElementById(`wizard-step-dot-${stepNum}`);
    if (!dot) return;
    dot.classList.toggle('is-active', numericStep === stepNum);
    dot.classList.toggle('is-completed', numericStep > stepNum);
    dot.disabled = targetStep === 'done' || stepNum > numericStep;
  });

  if (targetStep === 3) {
    renderWizardSummaryBar();
  }
}

/**
 * Renderiza el resumen compacto de la selección de pasos 1 y 2 en la cabecera del paso 3.
 */
function renderWizardSummaryBar() {
  const bar = document.getElementById('wizard-summary-bar');
  if (!bar) return;
  bar.innerHTML = `
    <strong>${escapeHtml(state.booking.type)}</strong>
    <span>·</span>
    <span>${escapeHtml(state.booking.modality)}</span>
    <span>·</span>
    <strong>${escapeHtml(state.booking.dateLabel)} a las ${escapeHtml(state.booking.slot)} h</strong>
  `;
}

/**
 * Renderiza los pasos 1 y 2 del asistente (motivo, modalidad, días hábiles y horarios disponibles).
 *
 * Precondiciones:
 * - `upcomingDaysCache` fue generado y el perfil activo posee listas de `types`, `modalities` y `slots`.
 *
 * Postcondiciones:
 * - Sincroniza las tarjetas clickeables y deshabilita franjas ya tomadas en la agenda guardada.
 */
function renderWizardOptions() {
  const profile = getActiveProfile();

  const typesGrid = document.getElementById('wizard-types-grid');
  if (typesGrid) {
    typesGrid.innerHTML = profile.booking.types
      .map(
        (item) => `
        <button
          type="button"
          class="wizard-choice-card ${state.booking.type === item.label ? 'is-selected' : ''}"
          data-booking-type="${escapeHtml(item.label)}"
        >
          <span class="wizard-choice-card__title">${escapeHtml(item.label)}</span>
          <span class="wizard-choice-card__meta">${escapeHtml(item.meta)}</span>
        </button>
      `
      )
      .join('');
  }

  const modGrid = document.getElementById('wizard-modalities-grid');
  if (modGrid) {
    modGrid.innerHTML = profile.booking.modalities
      .map(
        (item) => `
        <button
          type="button"
          class="wizard-choice-card ${state.booking.modality === item.label ? 'is-selected' : ''}"
          data-booking-modality="${escapeHtml(item.label)}"
        >
          <span class="wizard-choice-card__title">${escapeHtml(item.label)}</span>
          <span class="wizard-choice-card__meta">${escapeHtml(item.meta)}</span>
        </button>
      `
      )
      .join('');
  }

  const datesWrap = document.getElementById('booking-dates');
  if (datesWrap) {
    datesWrap.innerHTML = upcomingDaysCache
      .map(
        (day) => `
        <button
          type="button"
          class="date-pill ${state.booking.dateKey === day.key ? 'is-selected' : ''}"
          data-booking-date="${escapeHtml(day.key)}"
        >
          <span class="date-pill__day">${escapeHtml(day.weekday)}</span>
          <span class="date-pill__num">${escapeHtml(day.dayNum)}</span>
          <span class="date-pill__month">${escapeHtml(day.monthShort)}</span>
        </button>
      `
      )
      .join('');
  }

  const occupiedSlots = new Set(
    state.bookings.filter((b) => b.dateKey === state.booking.dateKey).map((b) => b.slot)
  );

  // Si el slot elegido quedó ocupado, seleccionar automáticamente el primer horario libre
  if (occupiedSlots.has(state.booking.slot) || !state.booking.slot) {
    const firstFree = profile.booking.slots.find((s) => !occupiedSlots.has(s)) || '';
    state.booking.slot = firstFree;
  }

  const slotsWrap = document.getElementById('booking-slots');
  if (slotsWrap) {
    slotsWrap.innerHTML = profile.booking.slots
      .map((slot) => {
        const isTaken = occupiedSlots.has(slot);
        const isSelected = !isTaken && state.booking.slot === slot;
        return `
          <button
            type="button"
            class="slot-pill ${isSelected ? 'is-selected' : ''}"
            data-booking-slot="${escapeHtml(slot)}"
            ${isTaken ? 'disabled title="Horario reservado en agenda de prueba"' : ''}
          >
            ${escapeHtml(slot)}
          </button>
        `;
      })
      .join('');
  }

  const nextStep2Btn = document.getElementById('wizard-next-2');
  if (nextStep2Btn) nextStep2Btn.disabled = !state.booking.slot;
}

/**
 * Renderiza la lista lateral de turnos registrados en localStorage para el rubro activo.
 */
function renderRecentBookings() {
  const list = document.getElementById('recent-bookings');
  const resetBtn = document.getElementById('btn-reset-bookings');
  const profile = getActiveProfile();
  if (!list) return;

  if (resetBtn) resetBtn.hidden = state.bookings.length === 0;

  if (state.bookings.length === 0) {
    list.innerHTML = `
      <p style="font-size: 0.86rem; line-height: 1.6; color: var(--in-ink-muted)">
        Todavía no registraste turnos de prueba en <strong>${escapeHtml(
          profile.brandName
        )}</strong>. Completá los 3 pasos para probar la reserva instantánea y el bloqueo automático de horarios.
      </p>
    `;
    return;
  }

  list.innerHTML = state.bookings
    .map(
      (item) => `
      <article class="recent-item">
        <div class="recent-item__top">
          <span>${escapeHtml(item.code)}</span>
          <span>${escapeHtml(item.dateLabel)} · ${escapeHtml(item.slot)} h</span>
        </div>
        <div class="recent-item__title">${escapeHtml(item.type)}</div>
        <div class="recent-item__meta">${escapeHtml(item.clientName)} · ${escapeHtml(item.modality)}</div>
      </article>
    `
    )
    .join('');
}

/**
 * Construye el mensaje precargado de confirmación de turno para WhatsApp.
 *
 * Precondiciones:
 * - `record` contiene código, motivo, modalidad, fecha, horario y datos del solicitante.
 *
 * Postcondiciones:
 * - Devuelve una cadena clara lista para codificar con `buildWhatsAppUrl`.
 */
function buildBookingWhatsAppMessage(record) {
  const profile = getActiveProfile();
  const lines = [
    `Hola ${profile.brandName}, acabo de reservar un turno online:`,
    `Código: ${record.code}`,
    `Motivo: ${record.type}`,
    `Modalidad: ${record.modality}`,
    `Fecha y horario: ${record.dateLabel} a las ${record.slot} h`,
    `Nombre: ${record.clientName}`,
    `Teléfono: ${record.clientPhone}`
  ];

  if (record.clientExtra) {
    lines.push(`${profile.booking.extraLabel}: ${record.clientExtra}`);
  }
  if (record.clientNotes) {
    lines.push(`Comentarios: ${record.clientNotes}`);
  }
  lines.push('');
  lines.push('(Reserva generada desde la demo institucional interactiva de TALVEN)');
  return lines.join('\n');
}

/**
 * Muestra la pantalla de confirmación animada en el wizard con el comprobante del turno creado.
 *
 * Precondiciones:
 * - `record` es un registro de turno recién persistido.
 *
 * Postcondiciones:
 * - Actualiza código, filas del comprobante y enlace de WhatsApp, y transiciona al estado `'done'`.
 */
function showConfirmedReceipt(record) {
  const profile = getActiveProfile();
  const codeEl = document.getElementById('receipt-code');
  const titleEl = document.getElementById('receipt-title');
  const rowsEl = document.getElementById('receipt-rows');
  const waLink = document.getElementById('receipt-wa-link');

  if (codeEl) codeEl.textContent = `Código de reserva: ${record.code}`;
  if (titleEl) titleEl.textContent = `Turno confirmado en ${profile.brandName}`;

  if (rowsEl) {
    const rows = [
      { k: 'Motivo', v: record.type },
      { k: 'Modalidad', v: record.modality },
      { k: 'Fecha y horario', v: `${record.dateLabel} · ${record.slot} h` },
      { k: 'Solicitante', v: record.clientName },
      { k: 'Contacto', v: `${record.clientPhone} · ${record.clientEmail}` }
    ];
    if (record.clientExtra) rows.push({ k: profile.booking.extraLabel, v: record.clientExtra });
    if (record.clientNotes) rows.push({ k: 'Notas', v: record.clientNotes });

    rowsEl.innerHTML = rows
      .map(
        (r) => `
        <div class="receipt-row">
          <span>${escapeHtml(r.k)}</span>
          <strong>${escapeHtml(r.v)}</strong>
        </div>
      `
      )
      .join('');
  }

  if (waLink) {
    waLink.href = buildWhatsAppUrl(buildBookingWhatsAppMessage(record));
  }

  setWizardStep('done', 'next');
}

/**
 * Valida y registra la reserva de prueba desde el paso 3 del asistente.
 *
 * Precondiciones:
 * - El usuario envió el formulario `#booking-form`.
 *
 * Postcondiciones:
 * - Si los campos obligatorios son válidos, persiste el turno en localStorage, bloquea el horario
 *   y muestra la confirmación animada; de lo contrario informa el faltante.
 */
function handleBookingSubmit(event) {
  event.preventDefault();

  const profile = getActiveProfile();
  const nameInput = document.getElementById('client-name');
  const phoneInput = document.getElementById('client-phone');
  const emailInput = document.getElementById('client-email');
  const extraInput = document.getElementById('client-extra');
  const notesInput = document.getElementById('client-notes');
  const feedback = document.getElementById('booking-feedback');

  const clientName = nameInput ? nameInput.value.trim() : '';
  const clientPhone = phoneInput ? phoneInput.value.trim() : '';
  const clientEmail = emailInput ? emailInput.value.trim() : '';
  const clientExtra = extraInput ? extraInput.value.trim() : '';
  const clientNotes = notesInput ? notesInput.value.trim() : '';

  const showError = (msg) => {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.hidden = false;
  };

  if (clientName.length < 3) {
    showError('Ingresá tu nombre y apellido para registrar la reserva.');
    if (nameInput) nameInput.focus();
    return;
  }
  if (clientPhone.replace(/\D/g, '').length < 7) {
    showError('Ingresá un teléfono o WhatsApp válido.');
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    showError('Ingresá un correo electrónico válido.');
    if (emailInput) emailInput.focus();
    return;
  }
  if (!state.booking.slot) {
    showError('Elegí un horario disponible en el paso anterior.');
    setWizardStep(2, 'prev');
    return;
  }

  if (feedback) feedback.hidden = true;

  const code = `${profile.codePrefix}-${1000 + Math.floor(Math.random() * 8999)}`;
  const record = {
    code,
    type: state.booking.type,
    modality: state.booking.modality,
    dateKey: state.booking.dateKey,
    dateLabel: state.booking.dateLabel,
    slot: state.booking.slot,
    clientName,
    clientPhone,
    clientEmail,
    clientExtra,
    clientNotes
  };

  state.bookings.unshift(record);
  state.lastReceipt = record;
  persistRubroBookings();
  renderWizardOptions();
  renderRecentBookings();
  showConfirmedReceipt(record);
  showToast(`Turno ${code} confirmado en agenda de prueba`);
}

/**
 * Cambia integralmente el rubro profesional activo transformando diseño, layout, estimador y agenda.
 *
 * Precondiciones:
 * - `nextRubroId` existe en `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Actualiza `data-theme`, resetea el wizard al paso 1 con datos del nuevo rubro y renderiza toda la página.
 */
function switchRubro(nextRubroId, announce = true) {
  if (!RUBRO_PROFILES[nextRubroId]) return;

  state.rubroId = nextRubroId;
  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });

  const profile = getActiveProfile();
  state.estimator = { ...profile.estimator.defaultState };
  displayedMin = 0;
  displayedMax = 0;

  loadRubroBookings(nextRubroId);
  upcomingDaysCache = generateUpcomingBusinessDays(5);

  state.booking = {
    type: profile.booking.types[0].label,
    modality: profile.booking.modalities[0].label,
    dateKey: upcomingDaysCache[0].key,
    dateLabel: upcomingDaysCache[0].fullLabel,
    slot: profile.booking.slots[0]
  };

  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) rubroSelect.value = nextRubroId;

  const feedback = document.getElementById('booking-feedback');
  if (feedback) feedback.hidden = true;

  renderIdentity();
  renderServicesShowcase();
  renderEstimator(true);
  renderWizardOptions();
  renderRecentBookings();
  setWizardStep(1, 'next');

  if (announce) {
    showToast(`Cambiaste el formato a ${profile.brandName} (${profile.rubroLabel})`);
  }
}

function updateScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  bar.style.transform = `scaleX(${ratio})`;
}

/**
 * Vincula todos los eventos interactivos de rubros, servicios, estimador y asistente de 3 pasos.
 */
function bindEvents() {
  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) {
    rubroSelect.addEventListener('change', (e) => {
      switchRubro(e.target.value, true);
    });
  }

  // Botones dentro de los 4 formatos de servicios
  const showcase = document.getElementById('services-showcase');
  if (showcase) {
    showcase.addEventListener('click', (e) => {
      const estBtn = e.target.closest('[data-svc-estimate]');
      if (estBtn) {
        const svcId = estBtn.getAttribute('data-svc-estimate');
        const profile = getActiveProfile();
        const svc = profile.services.find((s) => s.id === svcId);
        if (svc && svc.preset) {
          state.estimator = { ...svc.preset };
          renderEstimator(false);
          const estSec = document.getElementById('estimador');
          if (estSec) estSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast(`Cargamos el escenario "${svc.title}" en el estimador`);
        }
        return;
      }

      const bookBtn = e.target.closest('[data-svc-book]');
      if (bookBtn) {
        const bookingType = bookBtn.getAttribute('data-svc-book');
        if (bookingType) {
          state.booking.type = bookingType;
          renderWizardOptions();
          setWizardStep(1, 'next');
          const turnSec = document.getElementById('turnos');
          if (turnSec) turnSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast(`Seleccionamos "${bookingType}" en el asistente`);
        }
      }
    });
  }

  // Controles del estimador en vivo
  const g1Wrap = document.getElementById('est-g1-buttons');
  if (g1Wrap) {
    g1Wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-g1]');
      if (!btn) return;
      state.estimator.g1 = btn.getAttribute('data-est-g1');
      renderEstimator(false);
    });
  }

  const g2Wrap = document.getElementById('est-g2-buttons');
  if (g2Wrap) {
    g2Wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-g2]');
      if (!btn) return;
      state.estimator.g2 = btn.getAttribute('data-est-g2');
      renderEstimator(false);
    });
  }

  const rangeInput = document.getElementById('est-range-input');
  if (rangeInput) {
    rangeInput.addEventListener('input', (e) => {
      state.estimator.rangeVal = Number(e.target.value);
      renderEstimator(false);
    });
  }

  const addon1 = document.getElementById('est-addon-1');
  if (addon1) {
    addon1.addEventListener('change', (e) => {
      state.estimator.addon1 = e.target.checked;
      renderEstimator(false);
    });
  }

  const addon2 = document.getElementById('est-addon-2');
  if (addon2) {
    addon2.addEventListener('change', (e) => {
      state.estimator.addon2 = e.target.checked;
      renderEstimator(false);
    });
  }

  const copyEstBtn = document.getElementById('btn-copy-estimate');
  if (copyEstBtn) {
    copyEstBtn.addEventListener('click', () => {
      const profile = getActiveProfile();
      const result = profile.estimator.calculate(state.estimator);
      const notesInput = document.getElementById('client-notes');
      if (notesInput) notesInput.value = result.summaryText;
      setWizardStep(1, 'next');
      const turnSec = document.getElementById('turnos');
      if (turnSec) turnSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast('Sumamos tu estimación a las notas de la reserva');
    });
  }

  // Navegación del Wizard de 3 pasos
  document.querySelectorAll('[data-go-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-go-step'));
      const current = Number(state.wizardStep);
      if (target < current) setWizardStep(target, 'prev');
    });
  });

  const typesGrid = document.getElementById('wizard-types-grid');
  if (typesGrid) {
    typesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-booking-type]');
      if (!card) return;
      state.booking.type = card.getAttribute('data-booking-type');
      renderWizardOptions();
    });
  }

  const modGrid = document.getElementById('wizard-modalities-grid');
  if (modGrid) {
    modGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-booking-modality]');
      if (!card) return;
      state.booking.modality = card.getAttribute('data-booking-modality');
      renderWizardOptions();
    });
  }

  const datesWrap = document.getElementById('booking-dates');
  if (datesWrap) {
    datesWrap.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-booking-date]');
      if (!pill) return;
      const key = pill.getAttribute('data-booking-date');
      const found = upcomingDaysCache.find((d) => d.key === key);
      if (!found) return;
      state.booking.dateKey = found.key;
      state.booking.dateLabel = found.fullLabel;
      renderWizardOptions();
    });
  }

  const slotsWrap = document.getElementById('booking-slots');
  if (slotsWrap) {
    slotsWrap.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-booking-slot]');
      if (!pill || pill.disabled) return;
      state.booking.slot = pill.getAttribute('data-booking-slot');
      renderWizardOptions();
    });
  }

  const next1 = document.getElementById('wizard-next-1');
  const back2 = document.getElementById('wizard-back-2');
  const next2 = document.getElementById('wizard-next-2');
  const back3 = document.getElementById('wizard-back-3');
  const newBookingBtn = document.getElementById('wizard-new-booking');

  if (next1) next1.addEventListener('click', () => setWizardStep(2, 'next'));
  if (back2) back2.addEventListener('click', () => setWizardStep(1, 'prev'));
  if (next2) next2.addEventListener('click', () => setWizardStep(3, 'next'));
  if (back3) back3.addEventListener('click', () => setWizardStep(2, 'prev'));
  if (newBookingBtn) {
    newBookingBtn.addEventListener('click', () => {
      const form = document.getElementById('booking-form');
      if (form) form.reset();
      renderWizardOptions();
      setWizardStep(1, 'prev');
    });
  }

  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) bookingForm.addEventListener('submit', handleBookingSubmit);

  const resetBtn = document.getElementById('btn-reset-bookings');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetDemoState(STORAGE_PREFIX + state.rubroId, () => ({ bookings: [] }));
      state.bookings = [];
      renderWizardOptions();
      renderRecentBookings();
      showToast('Agenda de prueba limpiada');
    });
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
}

/**
 * Inicializa el sitio institucional resolviendo el rubro desde la URL o almacenamiento local.
 *
 * Precondiciones:
 * - El DOM de `demos/web-institucional.html` está disponible.
 *
 * Postcondiciones:
 * - Hidrata enlaces de WhatsApp, enlaza eventos y renderiza la profesión inicial activa.
 */
function init() {
  hydrateStaticWhatsAppLinks();
  bindEvents();

  const params = new URLSearchParams(window.location.search);
  const urlRubro = params.get('rubro');
  const savedPref = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    (urlRubro && RUBRO_PROFILES[urlRubro] && urlRubro) ||
    (savedPref.rubroId && RUBRO_PROFILES[savedPref.rubroId] && savedPref.rubroId) ||
    DEFAULT_RUBRO_ID;

  switchRubro(initialRubro, false);
  updateScrollProgress();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
