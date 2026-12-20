/**
 * Controlador interactivo del sitio institucional adaptable por rubro (Demo Web 02 — TALVEN).
 * Adapta íntegramente identidad visual, tipografía, servicios, estimador de honorarios/presupuesto
 * y agenda de turnos online con comprobante en pantalla y confirmación por WhatsApp.
 */

import { loadDemoState, resetDemoState, saveDemoState } from './storage.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_institucional_rubro_v2_';
const ACTIVE_RUBRO_KEY = 'web_institucional_active_rubro_v2';
const DEFAULT_RUBRO_ID = 'contable';

function formatArs(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}

export const RUBRO_PROFILES = Object.freeze({
  contable: {
    id: 'contable',
    theme: 'contable',
    codePrefix: 'EVA',
    brandMark: 'EVA',
    brandName: 'Estudio Vera & Asociados',
    brandSub: 'Estudio Contable y Fiscal · CABA y GBA',
    rubroLabel: 'Estudio Contable y Fiscal',
    navEstimatorLabel: 'Estimador de abono',
    navBookingLabel: 'Reservar consulta',
    heroEyebrow: 'Estudio Contable · CABA y GBA',
    heroTitle: 'Orden contable y previsibilidad fiscal para tomar mejores decisiones.',
    heroLead:
      'Acompañamos a profesionales independientes, pymes y sociedades con liquidación mensual clara, alertas tempranas de vencimientos y reportes comprensibles.',
    heroCtaPrimary: 'Estimar abono mensual',
    heroCtaSecondary: 'Reservar consulta online',
    heroImage: '../assets/images/demos/inst-contable.jpg',
    heroImageAlt: 'Sala ejecutiva de Estudio Vera & Asociados con mesa de reuniones y documentación contable',
    heroPhotoTag: 'Oficina Central · CABA',
    credentials: [
      { k: 'Trayectoria', v: '+14 años en pymes y servicios' },
      { k: 'Matriculación', v: 'CPCECABA · Tomo 392' },
      { k: 'Tiempo de respuesta', v: 'Menos de 24 h hábiles' },
      { k: 'Atención', v: 'Presencial en CABA y virtual' }
    ],
    pillars: [
      {
        num: '01',
        title: 'Calendario sin sobresaltos',
        desc: 'Recibís tus vencimientos, saldos a pagar y alertas de recategorización con anticipación real.'
      },
      {
        num: '02',
        title: 'Lenguaje claro para decidir',
        desc: 'Traducimos números fiscales y balances en indicadores concretos sobre margen, impuestos y caja.'
      },
      {
        num: '03',
        title: 'Trato directo con socios',
        desc: 'Cada cuenta tiene un contador responsable asignado y seguimiento ordenado por canales definidos.'
      }
    ],
    servicesEyebrow: 'Áreas de práctica',
    servicesTitle: 'Servicios contables estructurados por etapa.',
    servicesLead:
      'Elegí el área que mejor se ajusta a tu estructura actual para revisar entregables y simular un escenario.',
    services: [
      {
        id: 'monotributo',
        code: 'Área 01',
        tabTitle: 'Monotributo',
        title: 'Monotributo, recategorizaciones y profesionales independientes',
        desc: 'Ordenamos tu facturación mensual, controlamos topes acumulados y evitamos recategorizaciones de oficio o exclusiones inesperadas.',
        idealFor: 'Profesionales independientes, consultores, salud y comercios en régimen simplificado.',
        cadence: 'Seguimiento mensual de facturación y alertas semestrales de recategorización.',
        deliverables: [
          'Control mensual de facturación acumulada y parámetros vigentes',
          'Liquidación de Ingresos Brutos local o Convenio Multilateral',
          'Recategorización semestral con proyección anual de impacto',
          'Asistencia en facturación electrónica y exportación de servicios',
          'Certificaciones de ingresos firmadas para bancos y alquileres'
        ],
        preset: { g1: 'monotributo', g2: 'tier1', rangeVal: 0, addon1: false, addon2: false },
        bookingType: 'Ordenamiento Monotributo / RI'
      },
      {
        id: 'pymes',
        code: 'Área 02',
        tabTitle: 'Pymes y Sociedades',
        title: 'Gestión impositiva y contable integral para pymes y sociedades',
        desc: 'Llevamos la contabilidad mensual y las liquidaciones nacionales y provinciales de tu empresa con calendario anticipado y cierre de balance ordenado.',
        idealFor: 'SRL, SA, SAS y responsables inscriptos con operación comercial o de servicios en expansión.',
        cadence: 'Cierre impositivo mensual y reunión trimestral de planificación fiscal.',
        deliverables: [
          'Liquidación mensual de IVA, Libro IVA Digital e Ingresos Brutos',
          'Contabilidad mensual, conciliaciones bancarias y libros rubricados',
          'Armado y presentación de estados contables anuales ante IGJ / DPPJ',
          'Liquidación de Impuesto a las Ganancias sociedades y participaciones',
          'Proyección de anticipos y planificación fiscal preventiva'
        ],
        preset: { g1: 'sociedad', g2: 'tier2', rangeVal: 6, addon1: true, addon2: true },
        bookingType: 'Diagnóstico Pyme / Sociedad'
      },
      {
        id: 'sueldos',
        code: 'Área 03',
        tabTitle: 'Sueldos',
        title: 'Liquidación de haberes, cargas sociales y cumplimiento laboral',
        desc: 'Administramos tu nómina respetando convenios colectivos, novedades mensuales y presentaciones en término ante ARCA y sindicatos.',
        idealFor: 'Empresas de 1 a 30 colaboradores que buscan puntualidad y cero errores en recibos y F.931.',
        cadence: 'Corte mensual de novedades y entrega de recibos 48 h antes del pago.',
        deliverables: [
          'Emisión de recibos digitales y Libro de Sueldos Digital',
          'Liquidación de cargas sociales (F.931) y boletas sindicales',
          'Altas, bajas, licencias, vacaciones, SAC y liquidaciones finales',
          'Asesoramiento en convenios colectivos de actividad',
          'Respuestas ante inspecciones laborales y certificaciones'
        ],
        preset: { g1: 'sociedad', g2: 'tier2', rangeVal: 12, addon1: false, addon2: false },
        bookingType: 'Liquidación de Sueldos'
      },
      {
        id: 'auditoria',
        code: 'Área 04',
        tabTitle: 'Auditoría',
        title: 'Auditoría de estados contables, control interno y diagnósticos',
        desc: 'Emitimos informes independientes de auditoría y revisamos circuitos administrativos para dar respaldo ante bancos, socios e inversores.',
        idealFor: 'Sociedades que requieren balance auditado, orden interno o evaluación de procesos.',
        cadence: 'Plan de auditoría por hitos con informe ejecutivo de hallazgos.',
        deliverables: [
          'Auditoría externa anual de estados contables con firma matriculada',
          'Revisión de circuitos de facturación, compras, tesorería e inventarios',
          'Due diligence contable y fiscal para ingreso de socios',
          'Informes especiales y certificaciones contables a medida',
          'Matriz de riesgos fiscales y plan de regularización'
        ],
        preset: { g1: 'sociedad', g2: 'tier3', rangeVal: 16, addon1: true, addon2: true },
        bookingType: 'Auditoría y Balances'
      }
    ],
    estimator: {
      eyebrow: 'Honorarios transparentes',
      title: 'Estimador de abono mensual',
      lead: 'Configurá tu encuadre fiscal, volumen de comprobantes y nómina para conocer un rango mensual de referencia.',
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
      rangeLabel: 'Empleados en nómina (liquidación de sueldos)',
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
          'Liquidaciones impositivas mensuales y seguimiento de vencimientos',
          'Control de cuenta corriente tributaria y domicilio fiscal electrónico',
          'Reunión inicial de ordenamiento y migración sin costo'
        ];
        if (est.rangeVal > 0) deliverables.push(`Liquidación mensual para ${est.rangeVal} colaboradores + F.931`);
        if (est.addon2) deliverables.push('Informe mensual de resultados, caja e impuestos proyectados');

        return {
          min,
          max,
          unitNote: 'Valores mensuales orientativos en pesos argentinos (no incluye tasas de certificación de balance).',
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
      title: 'Reservá tu primera consulta',
      lead: 'Elegí el tema, un día hábil y el horario que mejor te quede. Confirmás en pantalla y podés avisar directo por WhatsApp.',
      types: [
        'Ordenamiento Monotributo / RI',
        'Diagnóstico Pyme / Sociedad',
        'Liquidación de Sueldos',
        'Auditoría y Balances'
      ],
      modalities: ['Videollamada (Google Meet)', 'Presencial en oficina (CABA)'],
      slots: ['09:30', '11:00', '14:00', '15:30', '17:00'],
      extraLabel: 'Empresa o actividad',
      extraPlaceholder: 'Ej: Estudio de diseño / Comercio minorista'
    }
  },

  salud: {
    id: 'salud',
    theme: 'salud',
    codePrefix: 'CDA',
    brandMark: 'CDA',
    brandName: 'Centro Dental Alvear',
    brandSub: 'Consultorio Odontológico Integral · Recoleta, CABA',
    rubroLabel: 'Consultorio Odontológico',
    navEstimatorLabel: 'Presupuesto orientativo',
    navBookingLabel: 'Pedir turno online',
    heroEyebrow: 'Odontología Digital · Recoleta, CABA',
    heroTitle: 'Odontología precisa, trato sereno y diagnóstico digital en la primera visita.',
    heroLead:
      'Combinamos odontología preventiva, ortodoncia invisible e implantología guiada con escaneo 3D sin pastas molestas. Estimá tu consulta o reservá turno online en menos de un minuto.',
    heroCtaPrimary: 'Estimar tratamiento',
    heroCtaSecondary: 'Reservar turno online',
    heroImage: '../assets/images/demos/inst-salud.jpg',
    heroImageAlt: 'Consultorio luminoso de Centro Dental Alvear con equipamiento de odontología digital',
    heroPhotoTag: 'Consultorio Digital · Recoleta',
    credentials: [
      { k: 'Equipo clínico', v: '6 odontólogos especialistas' },
      { k: 'Diagnóstico', v: 'Escáner intraoral 3D propio' },
      { k: 'Puntualidad', v: 'Turnos programados sin espera' },
      { k: 'Coberturas', v: 'OSDE, Swiss Medical y Particular' }
    ],
    pillars: [
      {
        num: '01',
        title: 'Diagnóstico claro antes de empezar',
        desc: 'Mostramos imágenes digitales de cada pieza y entregamos un plan de tratamiento escrito con tiempos y costos.'
      },
      {
        num: '02',
        title: 'Equipamiento de baja invasión',
        desc: 'Trabajamos con escáner 3D, radiografía digital y protocolos pensados para pacientes con sensibilidad o temor.'
      },
      {
        num: '03',
        title: 'Seguimiento continuo',
        desc: 'Recordatorios de control semestral y canal directo con recepción para reprogramaciones o dudas post-tratamiento.'
      }
    ],
    servicesEyebrow: 'Especialidades odontológicas',
    servicesTitle: 'Atención integral en un mismo consultorio.',
    servicesLead:
      'Conocé cada área clínica, los pasos de evaluación y cómo trabajamos con obras sociales, prepagas y pacientes particulares.',
    services: [
      {
        id: 'general',
        code: 'Especialidad 01',
        tabTitle: 'Odontología General',
        title: 'Diagnóstico integral, prevención y profilaxis ultrasónica',
        desc: 'Evaluación completa de piezas dentales, encías y mordida acompañada de limpieza profesional con ultrasonido y pulido suave.',
        idealFor: 'Controles semestrales, sensibilidad dental, caries iniciales o primera visita al consultorio.',
        cadence: 'Turno único de 45 minutos con plan preventivo personalizado.',
        deliverables: [
          'Historia clínica digital y odontograma fotográfico',
          'Limpieza ultrasónica y remoción de placa y manchas superficiales',
          'Control periodontal y técnica de cepillado personalizada',
          'Restauraciones estéticas con resinas compuestas de alta resistencia',
          'Informe de prioridades para planificar controles anuales'
        ],
        preset: { g1: 'particular', g2: 'general', rangeVal: 1, addon1: true, addon2: false },
        bookingType: 'Primera consulta y diagnóstico'
      },
      {
        id: 'ortodoncia',
        code: 'Especialidad 02',
        tabTitle: 'Ortodoncia Invisible',
        title: 'Alineadores transparentes planificados en 3D',
        desc: 'Corregimos alineación y mordida mediante placas transparentes removibles fabricadas a medida a partir de escaneo intraoral.',
        idealFor: 'Adultos y adolescentes que buscan comodidad, higiene sencilla y estética discreta.',
        cadence: 'Escaneo inicial + controles cada 4 a 6 semanas (presenciales o mixtos).',
        deliverables: [
          'Escaneo intraoral 3D sin moldes de silicona',
          'Simulación digital de evolución paso a paso antes de aprobar',
          'Set secuencial de alineadores transparentes a medida',
          'Controles periódicos de ajuste y evolución de mordida',
          'Contenciones finales para estabilizar el resultado'
        ],
        preset: { g1: 'reintegro', g2: 'ortodoncia', rangeVal: 3, addon1: true, addon2: false },
        bookingType: 'Evaluación Ortodoncia Invisible'
      },
      {
        id: 'implantes',
        code: 'Especialidad 03',
        tabTitle: 'Implantes',
        title: 'Implantología guiada y rehabilitación protésica',
        desc: 'Reemplazo fijo de piezas perdidas con implantes de titanio certificados y coronas de porcelana o zirconio con ajuste natural.',
        idealFor: 'Pacientes que necesitan recuperar función masticatoria y estabilidad a largo plazo.',
        cadence: 'Evaluación tomográfica + colocación planificada + rehabilitación definitiva.',
        deliverables: [
          'Evaluación clínica y lectura de tomografía 3D',
          'Plan quirúrgico guiado con tiempos estimados de oseointegración',
          'Implantes certificados con trazabilidad y garantía clínica',
          'Corona provisoria estética durante la etapa de cicatrización',
          'Rehabilitación final en porcelana libre de metal'
        ],
        preset: { g1: 'particular', g2: 'implantes', rangeVal: 2, addon1: true, addon2: true },
        bookingType: 'Consulta Implantología'
      },
      {
        id: 'estetica',
        code: 'Especialidad 04',
        tabTitle: 'Estética Dental',
        title: 'Blanqueamiento clínico y carillas mínimamente invasivas',
        desc: 'Tratamientos conservadores orientados a armonizar color, forma y proporción respetando siempre la estructura natural del diente.',
        idealFor: 'Quienes buscan luminosidad natural o corregir pequeños desgastes y fracturas.',
        cadence: 'Evaluación de tono + 1 a 2 sesiones clínicas según técnica elegida.',
        deliverables: [
          'Evaluación previa de esmalte y sensibilidad gingival',
          'Blanqueamiento combinado en consultorio y ambulatorio supervisado',
          'Diseño digital de sonrisa para pruebas previas en casos de carillas',
          'Carillas de cerámica o resina estratificada con acabado natural',
          'Guía de cuidados para sostener el resultado en el tiempo'
        ],
        preset: { g1: 'particular', g2: 'estetica', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Limpieza y Estética Dental'
      }
    ],
    estimator: {
      eyebrow: 'Orientación de aranceles',
      title: 'Estimador orientativo de atención',
      lead: 'Seleccioná tu cobertura, la especialidad y la complejidad estimada para ver una referencia antes de tu turno.',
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
      addon2Label: 'Solicitar franja preferencial vespertina o sábado por la mañana',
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
          { k: `Alcance (${est.rangeVal} ${est.rangeVal === 1 ? 'unidad' : 'unidades'})`, v: extraUnits > 0 ? `+ ${formatArs(extraUnits)}` : 'Base inicial' },
          { k: `Cobertura (${g1.label})`, v: g1.factor < 1 ? `Ahorro aprox. ${Math.round((1 - g1.factor) * 100)}%` : 'Arancel directo' }
        ];
        if (scanCost > 0) breakdown.push({ k: 'Escaneo 3D y panorámica', v: `+ ${formatArs(scanCost)}` });
        if (est.addon2) breakdown.push({ k: 'Preferencia horaria', v: 'Sin recargo (sujeto a cupo)' });

        const deliverables = [
          'Evaluación clínica personalizada con profesional matriculado',
          'Plan de tratamiento detallado por etapas y opciones de pago en cuotas',
          'Factura y documentación lista para gestionar reintegro si corresponde'
        ];
        if (est.addon1) deliverables.push('Registro fotográfico y escaneo intraoral 3D incluido');

        return {
          min,
          max,
          unitNote: 'Valor orientativo sujeto a diagnóstico presencial. Consultá planes en cuotas sin interés.',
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
      title: 'Reservá tu turno en el consultorio',
      lead: 'Seleccioná el motivo de visita, el día y la franja disponible. Recibís tu comprobante al instante.',
      types: [
        'Primera consulta y diagnóstico',
        'Evaluación Ortodoncia Invisible',
        'Consulta Implantología',
        'Limpieza y Estética Dental'
      ],
      modalities: ['Presencial en consultorio (Recoleta)', 'Pre-evaluación por videollamada'],
      slots: ['09:00', '10:30', '14:00', '16:00', '18:00'],
      extraLabel: 'Obra social / Prepaga o Particular',
      extraPlaceholder: 'Ej: OSDE 310 / Swiss Medical / Particular'
    }
  },

  arquitectura: {
    id: 'arquitectura',
    theme: 'arquitectura',
    codePrefix: 'MO',
    brandMark: 'M+O',
    brandName: 'Méndez + Obra',
    brandSub: 'Estudio de Arquitectura y Dirección de Obra · Buenos Aires',
    rubroLabel: 'Estudio de Arquitectura',
    navEstimatorLabel: 'Estimar honorarios',
    navBookingLabel: 'Agendar reunión',
    heroEyebrow: 'Arquitectura y Obra · CABA y Zona Norte',
    heroTitle: 'Espacios honestos, documentación precisa y control real de obra y presupuesto.',
    heroLead:
      'Proyectamos viviendas unifamiliares, reformas integrales y locales comerciales cuidando luz natural, materialidad y costos desde el primer croquis hasta la entrega de llaves.',
    heroCtaPrimary: 'Estimar proyecto y obra',
    heroCtaSecondary: 'Agendar reunión inicial',
    heroImage: '../assets/images/demos/inst-arquitectura.jpg',
    heroImageAlt: 'Estudio de arquitectura Méndez + Obra con maquetas, planos y luz natural',
    heroPhotoTag: 'Estudio Palermo · Obra y Proyecto',
    credentials: [
      { k: 'Superficie proyectada', v: '+42.000 m² construidos' },
      { k: 'Matrícula profesional', v: 'CPAU · Matrícula 28.410' },
      { k: 'Modalidad', v: 'Proyecto, legajo y dirección' },
      { k: 'Control de obra', v: 'Presupuesto cerrado por etapas' }
    ],
    pillars: [
      {
        num: '01',
        title: 'Documentación ejecutiva completa',
        desc: 'Planos de detalle, cómputo y especificaciones técnicas claras para cotizar gremios sin sorpresas.'
      },
      {
        num: '02',
        title: 'Seguimiento semanal en obra',
        desc: 'Certificaciones de avance, control de calidad de terminaciones y coordinación directa con contratistas.'
      },
      {
        num: '03',
        title: 'Arquitectura pensada para habitar',
        desc: 'Priorizamos ventilación cruzada, orientación solar, bajo mantenimiento y durabilidad de los materiales.'
      }
    ],
    servicesEyebrow: 'Alcances del estudio',
    servicesTitle: 'Acompañamiento técnico en cada instancia.',
    servicesLead:
      'Revisá cómo estructuramos cada tipo de encargo y estimá honorarios orientativos según superficie y alcance.',
    services: [
      {
        id: 'vivienda',
        code: 'Línea 01',
        tabTitle: 'Vivienda Unifamiliar',
        title: 'Proyecto completo de casa nueva en lote urbano o barrio cerrado',
        desc: 'Desarrollamos desde el estudio de factibilidad y código urbanístico hasta los planos constructivos listos para licitar y construir.',
        idealFor: 'Familias con lote propio o en búsqueda de terreno en GBA y CABA.',
        cadence: 'Anteproyecto (4 semanas) + Proyecto Ejecutivo (6 a 8 semanas).',
        deliverables: [
          'Estudio normativo, orientación y programa de necesidades',
          'Anteproyecto con plantas, cortes y visualizaciones 3D realistas',
          'Planos de arquitectura, estructuras e instalaciones completas',
          'Pliego de especificaciones técnicas y cómputo base',
          'Asistencia en comparativa de presupuestos de constructoras'
        ],
        preset: { g1: 'vivienda', g2: 'proyecto_dir', rangeVal: 180, addon1: true, addon2: false },
        bookingType: 'Reunión de vivienda nueva'
      },
      {
        id: 'reformas',
        code: 'Línea 02',
        tabTitle: 'Reformas Integrales',
        title: 'Actualización total de departamentos, PH y casas existentes',
        desc: 'Redistribuimos ambientes, renovamos cocinas, baños e instalaciones optimizando cada metro cuadrado con plazos controlados.',
        idealFor: 'Propietarios que compraron un inmueble a reciclar o buscan renovar su vivienda actual.',
        cadence: 'Relevamiento en sitio + proyecto ejecutivo + conducción de gremios.',
        deliverables: [
          'Relevamiento métrico y diagnóstico de instalaciones existentes',
          'Propuesta de redistribución espacial e iluminación',
          'Planos de demolición, albañilería, carpinterías y revestimientos',
          'Cronograma de obra y flujo estimado de compras',
          'Dirección técnica con visitas semanales y reporte fotográfico'
        ],
        preset: { g1: 'reforma', g2: 'proyecto_dir', rangeVal: 90, addon1: false, addon2: true },
        bookingType: 'Evaluación de reforma integral'
      },
      {
        id: 'locales',
        code: 'Línea 03',
        tabTitle: 'Locales Comerciales',
        title: 'Arquitectura comercial, showrooms, gastronomía y oficinas',
        desc: 'Traducimos la identidad de tu marca en un espacio funcional que mejore la circulación, la exhibición y los tiempos de apertura.',
        idealFor: 'Marcas, estudios, cafeterías y empresas que abren o mudan su espacio físico.',
        cadence: 'Diseño ágil con foco en fecha de inauguración y normativa vigente.',
        deliverables: [
          'Layout operativo de circulación, atención y guardado',
          'Diseño de fachada, iluminación escénica y señalética integrada',
          'Documentación de mobiliario fijo y mostradores a medida',
          'Coordinación de habilitaciones técnicas y seguridad',
          'Seguimiento de obra hasta apertura al público'
        ],
        preset: { g1: 'local', g2: 'proyecto', rangeVal: 110, addon1: true, addon2: true },
        bookingType: 'Proyecto de local comercial'
      },
      {
        id: 'direccion',
        code: 'Línea 04',
        tabTitle: 'Dirección de Obra',
        title: 'Conducción técnica, control de gremios y certificaciones',
        desc: 'Supervisamos la ejecución fiel al proyecto, controlamos plazos y validamos cada certificado de avance antes del pago.',
        idealFor: 'Obras con legajo aprobado que necesitan un equipo técnico presente en el día a día.',
        cadence: 'Visitas semanales pautadas, minutas de obra y tablero de certificaciones.',
        deliverables: [
          'Plan de trabajo y coordinación secuencial de rubros',
          'Control de calidad de materiales y ejecución en obra',
          'Revisión técnica de adicionales y certificaciones quincenales',
          'Minuta semanal escrita con registro fotográfico y pendientes',
          'Recepción provisoria y listado final de detalles de terminación'
        ],
        preset: { g1: 'vivienda', g2: 'proyecto_dir', rangeVal: 160, addon1: false, addon2: false },
        bookingType: 'Asesoría de compra de lote / inmueble'
      }
    ],
    estimator: {
      eyebrow: 'Cálculo por superficie y alcance',
      title: 'Estimador de honorarios de arquitectura',
      lead: 'Indicá el tipo de obra, la superficie aproximada en m² y el alcance deseado para obtener una referencia inicial.',
      outputKicker: 'Honorarios estimados de arquitectura',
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
      rangeLabel: 'Superficie aproximada a intervenir (m²)',
      rangeMin: 40,
      rangeMax: 350,
      rangeStep: 10,
      formatRange: (v) => `${v} m²`,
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
          { k: `${g1.label} (${est.rangeVal} m²)`, v: formatArs(est.rangeVal * g1.rateM2) },
          { k: `Alcance (${g2.label})`, v: `Factor x${g2.mult.toFixed(2)}` }
        ];
        if (permitsCost > 0) breakdown.push({ k: 'Planos y permisos', v: `+ ${formatArs(permitsCost)}` });
        if (interiorCost > 0) breakdown.push({ k: 'Interiorismo y mobiliario', v: `+ ${formatArs(interiorCost)}` });

        const deliverables = [
          'Relevamiento, estudio de código y anteproyecto con vistas 3D',
          'Legajo técnico completo para licitación y presupuesto de obra',
          'Esquema de pagos escalonado por entrega de cada etapa'
        ];
        if (est.g2 === 'proyecto_dir') deliverables.push('Dirección técnica con visitas semanales y control de certificaciones');

        return {
          min,
          max,
          unitNote: 'Honorarios profesionales orientativos por todo el encargo (no incluye costo de materiales ni mano de obra).',
          breakdown,
          deliverables,
          summaryText: `Estimación arquitectura (${g1.label}, ${est.rangeVal} m², ${g2.label}): ${formatArs(
            min
          )} a ${formatArs(max)}.`
        };
      }
    },
    booking: {
      eyebrow: 'Reunión de proyecto',
      title: 'Agendá una primera entrevista técnica',
      lead: 'Contanos sobre tu lote, inmueble o local. Revisamos viabilidad, plazos y próximos pasos sin compromiso.',
      types: [
        'Reunión de vivienda nueva',
        'Evaluación de reforma integral',
        'Proyecto de local comercial',
        'Asesoría de compra de lote / inmueble'
      ],
      modalities: ['Presencial en estudio (Palermo)', 'Videollamada con planos en pantalla'],
      slots: ['09:30', '11:30', '14:30', '16:00', '17:30'],
      extraLabel: 'Ubicación del lote o inmueble',
      extraPlaceholder: 'Ej: Tigre / Belgrano / Olivos (aprox. 140 m²)'
    }
  },

  juridico: {
    id: 'juridico',
    theme: 'juridico',
    codePrefix: 'RS',
    brandMark: 'R&S',
    brandName: 'Ríos & Socios',
    brandSub: 'Estudio Jurídico · Derecho Empresario y Contractual',
    rubroLabel: 'Estudio Jurídico',
    navEstimatorLabel: 'Estimar honorarios',
    navBookingLabel: 'Agendar consulta',
    heroEyebrow: 'Abogados · Buenos Aires y Jurisdicción Federal',
    heroTitle: 'Criterio jurídico preventivo para proteger acuerdos, marcas y patrimonio.',
    heroLead:
      'Asesoramos a socios, pymes y profesionales en constitución societaria, contratos comerciales, relaciones laborales y propiedad intelectual con diagnósticos concretos y confidencialidad estricta.',
    heroCtaPrimary: 'Estimar honorarios legales',
    heroCtaSecondary: 'Reservar consulta legal',
    heroImage: '../assets/images/demos/inst-juridico.jpg',
    heroImageAlt: 'Despacho jurídico de Ríos & Socios con biblioteca y mesa de directorio en madera oscura',
    heroPhotoTag: 'Estudio Jurídico · Tribunales, CABA',
    credentials: [
      { k: 'Matriculación', v: 'CPACF · Tomo 104 Folio 812' },
      { k: 'Experiencia', v: '+18 años en derecho empresario' },
      { k: 'Enfoque', v: 'Prevención y resolución ágil' },
      { k: 'Confidencialidad', v: 'Acuerdo NDA disponible al inicio' }
    ],
    pillars: [
      {
        num: '01',
        title: 'Contratos claros que evitan conflictos',
        desc: 'Redactamos instrumentos a medida de tu operación real, sin cláusulas genéricas ni vacíos riesgosos.'
      },
      {
        num: '02',
        title: 'Visión de negocio y riesgo',
        desc: 'Evaluamos alternativas prácticas midiendo tiempos, costos procesales y viabilidad antes de litigar.'
      },
      {
        num: '03',
        title: 'Respuesta directa y documentada',
        desc: 'Cada consulta incluye resumen escrito con próximos pasos, documentación requerida y presupuesto cerrado.'
      }
    ],
    servicesEyebrow: 'Prácticas legales',
    servicesTitle: 'Asesoramiento especializado para empresas y particulares.',
    servicesLead:
      'Explorá nuestras áreas de trabajo para ver alcances concretos y estimar la modalidad más conveniente.',
    services: [
      {
        id: 'societario',
        code: 'Práctica 01',
        tabTitle: 'Derecho Societario',
        title: 'Constitución de sociedades, acuerdos de socios y gobierno corporativo',
        desc: 'Estructuramos vehículos societarios sólidos (SRL, SA, SAS) y pactos entre socios para ordenar aportes, roles y salidas futuras.',
        idealFor: 'Socios fundadores, empresas familiares y pymes en reorganización societaria.',
        cadence: 'Relevamiento societario + redacción de estatutos y trámites ante IGJ / DPPJ.',
        deliverables: [
          'Constitución e inscripción de SRL, SA o SAS ante IGJ / DPPJ',
          'Redacción de acuerdos de socios (vesting, salida y valuación)',
          'Reformas estatutarias, cesión de cuotas y aumentos de capital',
          'Actualización de actas, libros societarios y registros de autoridades',
          'Asesoramiento en compraventa de paquetes accionarios'
        ],
        preset: { g1: 'pyme', g2: 'societario', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Consulta Derecho Societario'
      },
      {
        id: 'contratos',
        code: 'Práctica 02',
        tabTitle: 'Contratos Comerciales',
        title: 'Redacción, revisión y negociación de contratos comerciales',
        desc: 'Revisamos y redactamos contratos de servicios, distribución, franquicia, locación comercial y licencias tecnológicas con foco en cobrabilidad y límites de responsabilidad.',
        idealFor: 'Agencias, estudios, proveedoras B2B, marcas y desarrolladores de software.',
        cadence: 'Entrega de borrador comentado en 72 h hábiles o versión urgente en 48 h.',
        deliverables: [
          'Contratos de prestación de servicios, SLA y desarrollo a medida',
          'Acuerdos de distribución, representación comercial y confidencialidad',
          'Revisión línea por línea de contratos recibidos de grandes clientes',
          'Términos, condiciones y políticas de privacidad para plataformas digitales',
          'Acompañamiento en rondas de negociación con la contraparte'
        ],
        preset: { g1: 'pyme', g2: 'contratos', rangeVal: 3, addon1: false, addon2: true },
        bookingType: 'Redacción o revisión de contratos'
      },
      {
        id: 'laboral',
        code: 'Práctica 03',
        tabTitle: 'Laboral Empresas',
        title: 'Asesoramiento laboral preventivo y representación en conflictos',
        desc: 'Prevenimos contingencias en contrataciones, sanciones, desvinculaciones y acuerdos ante SECLO con criterio técnico y respaldo documental.',
        idealFor: 'Empleadores pymes y gerencias que buscan ordenar su gestión de personal.',
        cadence: 'Abono preventivo mensual o intervención puntual en audiencias y acuerdos.',
        deliverables: [
          'Auditoría preventiva de legajos, modalidades y esquemas de contratación',
          'Redacción de reglamentos internos, políticas de teletrabajo y notificaciones',
          'Asistencia en desvinculaciones y acuerdos espontáneos o ante SECLO',
          'Contestación de telegramas laborales e intimaciones',
          'Defensa letrada en instancias administrativas y judiciales'
        ],
        preset: { g1: 'empresa', g2: 'laboral', rangeVal: 4, addon1: true, addon2: false },
        bookingType: 'Asesoramiento Laboral Preventivo'
      },
      {
        id: 'propiedad',
        code: 'Práctica 04',
        tabTitle: 'Propiedad Intelectual',
        title: 'Registro de marcas, derechos de autor y protección de activos digitales',
        desc: 'Aseguramos la titularidad de tus marcas ante INPI, software, contenidos y licencias frente a copias o usos no autorizados.',
        idealFor: 'Marcas comerciales, startups, estudios creativos y negocios digitales.',
        cadence: 'Búsqueda de antecedentes previa + presentación y custodia durante 10 años.',
        deliverables: [
          'Búsqueda de viabilidad marcaria en clases de Niza antes de invertir',
          'Presentación y seguimiento completo de registro de marca ante INPI',
          'Contestación de oposiciones y vistas administrativas',
          'Registro de software, obras y cesiones de propiedad intelectual',
          'Intimaciones por infracción de marca en redes y marketplaces'
        ],
        preset: { g1: 'particular', g2: 'propiedad', rangeVal: 2, addon1: false, addon2: false },
        bookingType: 'Registro de Marca y Propiedad Intelectual'
      }
    ],
    estimator: {
      eyebrow: 'Previsibilidad en honorarios',
      title: 'Estimador orientativo de honorarios legales',
      lead: 'Indicá tu perfil, el área legal y el alcance para ver una referencia antes de coordinar la entrevista.',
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
      addon1Label: 'Modalidad abono preventivo mensual (en lugar de gestión puntual)',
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
        if (urgencyCost > 0) breakdown.push({ k: 'Prioridad 48 h hábiles', v: `+ ${formatArs(urgencyCost)}` });

        const deliverables = [
          'Entrevista inicial confidencial con socio del área',
          'Diagnóstico jurídico escrito con mapa de riesgos y alternativas',
          'Propuesta cerrada de honorarios y plazos antes de iniciar trámites'
        ];
        if (est.addon1) deliverables.push('Consultas preventivas mensuales y revisión continua de documentos');

        return {
          min,
          max,
          unitNote: est.addon1
            ? 'Referencia mensual de abono preventivo en pesos argentinos (no incluye tasas oficiales ni sellados).'
            : 'Referencia orientativa por gestión puntual (no incluye tasas de IGJ, INPI ni sellados).',
          breakdown,
          deliverables,
          summaryText: `Estimación legal (${g2.label}, ${g1.label}, ${est.addon1 ? 'abono mensual' : 'gestión puntual'}): ${formatArs(
            min
          )} a ${formatArs(max)}.`
        };
      }
    },
    booking: {
      eyebrow: 'Entrevista confidencial',
      title: 'Reservá tu consulta jurídica',
      lead: 'Seleccioná el área legal, la modalidad y el horario disponible. Obtenés tu comprobante inmediato y enlace directo por WhatsApp.',
      types: [
        'Consulta Derecho Societario',
        'Redacción o revisión de contratos',
        'Asesoramiento Laboral Preventivo',
        'Registro de Marca y Propiedad Intelectual'
      ],
      modalities: ['Videollamada confidencial', 'Presencial en estudio (Tribunales / CABA)'],
      slots: ['09:30', '11:00', '14:00', '15:30', '17:00'],
      extraLabel: 'Empresa, marca o referencia del caso',
      extraPlaceholder: 'Ej: SRL tecnológica / Marca comercial'
    }
  }
});

const state = {
  rubroId: DEFAULT_RUBRO_ID,
  activeServiceId: '',
  estimator: { g1: '', g2: '', rangeVal: 0, addon1: false, addon2: false },
  upcomingDates: [],
  selectedDateIso: '',
  selectedSlot: '',
  bookings: [],
  activeReceiptId: null
};

let toastTimer = null;

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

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
 * Genera los próximos 8 días hábiles (lunes a viernes) a partir de mañana.
 *
 * Precondiciones:
 * - El reloj del navegador dispone de una fecha válida.
 *
 * Postcondiciones:
 * - Devuelve un arreglo de 8 objetos `{ iso, dayShort, numLabel, fullLabel }`.
 */
function buildUpcomingWeekdays(count = 8) {
  const days = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow === 0 || dow === 6) continue;

    const iso = cursor.toISOString().slice(0, 10);
    const dayShort = cursor
      .toLocaleDateString('es-AR', { weekday: 'short' })
      .replace('.', '')
      .toUpperCase();
    const numLabel = cursor.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' });
    const fullLabel = cursor.toLocaleDateString('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    });

    days.push({ iso, dayShort, numLabel, fullLabel });
  }

  return days;
}

/**
 * Determina si un horario se encuentra ocupado (por reservas de prueba guardadas o bloqueos de agenda).
 *
 * Precondiciones:
 * - `dateIso` tiene formato YYYY-MM-DD y `slot` pertenece a la grilla del rubro activo.
 *
 * Postcondiciones:
 * - Devuelve `true` si el horario no está disponible y `false` si se puede reservar.
 */
function isSlotOccupied(dateIso, slot) {
  const booked = state.bookings.some((b) => b.dateIso === dateIso && b.slot === slot);
  if (booked) return true;

  const dayIndex = state.upcomingDates.findIndex((d) => d.iso === dateIso);
  const profile = getActiveProfile();
  const slotIndex = profile.booking.slots.indexOf(slot);
  if (dayIndex < 0 || slotIndex < 0) return false;

  const seed = (dayIndex * 3 + slotIndex + state.rubroId.length) % 7;
  return seed === 1;
}

function loadRubroBookings(rubroId) {
  const saved = loadDemoState(STORAGE_PREFIX + rubroId, () => []);
  state.bookings = Array.isArray(saved) ? saved : [];
  state.activeReceiptId = state.bookings.length > 0 ? state.bookings[0].id : null;
}

function persistRubroBookings() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, state.bookings);
}

let activeHeroSlot = 'a';
let heroSwapToken = 0;

/**
 * Sincroniza la barra superior `.scroll-progress` con el desplazamiento vertical del sitio.
 *
 * Precondiciones:
 * - Existe el elemento `#scroll-progress` en el DOM.
 *
 * Postcondiciones:
 * - Actualiza `transform: scaleX(...)` en respuesta a `scroll` y `resize` sin bloquear el hilo principal.
 */
function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;

  let ticking = false;
  const update = () => {
    ticking = false;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  update();
}

/**
 * Actualiza la fotografía principal del estudio/consultorio con crossfade y zoom-settle suave.
 *
 * Precondiciones:
 * - `profile` incluye `heroImage`, `heroImageAlt` y `heroPhotoTag`.
 * - Existen `#inst-hero-photo-a` y `#inst-hero-photo-b` en el DOM.
 *
 * Postcondiciones:
 * - Precarga y muestra la fotografía real de la profesión activa y actualiza su etiqueta superior.
 */
function updateHeroPhoto(profile, isInitial = false) {
  const imgA = document.getElementById('inst-hero-photo-a');
  const imgB = document.getElementById('inst-hero-photo-b');
  const tagEl = document.getElementById('inst-hero-photo-tag');

  if (tagEl) tagEl.textContent = profile.heroPhotoTag;
  if (!imgA || !imgB) return;

  const token = ++heroSwapToken;
  const currentImg = activeHeroSlot === 'a' ? imgA : imgB;
  const nextImg = activeHeroSlot === 'a' ? imgB : imgA;

  if (isInitial) {
    currentImg.classList.remove('is-active');
    currentImg.src = profile.heroImage;
    currentImg.alt = profile.heroImageAlt;
    currentImg.removeAttribute('aria-hidden');
    nextImg.classList.remove('is-active');
    nextImg.setAttribute('aria-hidden', 'true');
    void currentImg.offsetWidth;
    window.requestAnimationFrame(() => {
      if (token === heroSwapToken) {
        currentImg.classList.add('is-active');
      }
    });
    return;
  }

  const commitSwap = () => {
    if (token !== heroSwapToken) return;
    nextImg.src = profile.heroImage;
    nextImg.alt = profile.heroImageAlt;
    nextImg.removeAttribute('aria-hidden');
    nextImg.classList.remove('is-active');
    void nextImg.offsetWidth;
    nextImg.classList.add('is-active');

    currentImg.classList.remove('is-active');
    currentImg.setAttribute('aria-hidden', 'true');
    activeHeroSlot = activeHeroSlot === 'a' ? 'b' : 'a';
  };

  const preloader = new Image();
  preloader.onload = commitSwap;
  preloader.onerror = commitSwap;
  preloader.src = profile.heroImage;
  if (preloader.complete) {
    commitSwap();
  }
}

/**
 * Aplica al DOM toda la identidad visual, cabecera, hero, credenciales y pilares del rubro activo.
 *
 * Precondiciones:
 * - `state.rubroId` corresponde a un perfil válido en `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Actualiza `data-theme`, `<title>`, marca, hero, fotografía de estudio, credenciales, pilares y enlace CTA de TALVEN.
 */
function renderIdentityAndHero(isInitial = false) {
  const profile = getActiveProfile();
  const stage = document.getElementById('site-stage');
  if (stage) stage.setAttribute('data-theme', profile.theme);

  document.title = `${profile.brandName} — ${profile.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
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

  updateHeroPhoto(profile, isInitial);

  const extraInput = document.getElementById('client-extra');
  if (extraInput) extraInput.placeholder = profile.booking.extraPlaceholder;

  const credentialsEl = document.getElementById('hero-credentials');
  if (credentialsEl) {
    credentialsEl.innerHTML = profile.credentials
      .map(
        (row) => `
        <div class="inst-credential-row">
          <span class="inst-credential-row__k">${escapeHtml(row.k)}</span>
          <span class="inst-credential-row__v">${escapeHtml(row.v)}</span>
        </div>`
      )
      .join('');
  }

  const pillarsEl = document.getElementById('pillars-strip');
  if (pillarsEl) {
    pillarsEl.innerHTML = profile.pillars
      .map(
        (pillar) => `
        <article class="pillar-cell">
          <div class="pillar-cell__num">${escapeHtml(pillar.num)}</div>
          <h3 class="pillar-cell__title">${escapeHtml(pillar.title)}</h3>
          <p class="pillar-cell__desc">${escapeHtml(pillar.desc)}</p>
        </article>`
      )
      .join('');
  }

  const footerBrand = document.getElementById('inst-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(profile.brandName)}</strong> (${escapeHtml(
      profile.rubroLabel
    )}) — Firma profesional ficticia de ejemplo. Cambiá el rubro desde la barra superior para probar otras identidades.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo de sitio institucional (${profile.brandName} — ${profile.rubroLabel}) y quiero una web así para mi estudio o consultorio.`
      )
    );
  }
}

function renderServices({ animate = false } = {}) {
  const profile = getActiveProfile();
  const tabsBar = document.getElementById('service-tabs-bar');
  if (!tabsBar) return;

  const activeService =
    profile.services.find((s) => s.id === state.activeServiceId) || profile.services[0];
  state.activeServiceId = activeService.id;

  tabsBar.innerHTML = profile.services
    .map((svc) => {
      const active = svc.id === activeService.id;
      return `<button
        type="button"
        role="tab"
        aria-selected="${active ? 'true' : 'false'}"
        class="service-tab-btn ${active ? 'is-active' : ''}"
        data-service-id="${escapeHtml(svc.id)}"
      >
        <span class="service-tab-btn__code">${escapeHtml(svc.code)}</span>
        <span class="service-tab-btn__title">${escapeHtml(svc.tabTitle)}</span>
      </button>`;
    })
    .join('');

  document.getElementById('svc-code').textContent = activeService.code;
  document.getElementById('svc-title').textContent = activeService.title;
  document.getElementById('svc-desc').textContent = activeService.desc;
  document.getElementById('svc-ideal').textContent = activeService.idealFor;
  document.getElementById('svc-cadence').textContent = activeService.cadence;
  document.getElementById('svc-deliverables').innerHTML = activeService.deliverables
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  if (animate) {
    const panel = document.getElementById('service-panel');
    if (panel) {
      panel.classList.remove('is-switching');
      void panel.offsetWidth;
      panel.classList.add('is-switching');
    }
  }
}

/**
 * Renderiza los controles dinámicos y el resultado calculado del estimador del rubro activo.
 *
 * Precondiciones:
 * - `state.estimator` contiene valores consistentes con el esquema `profile.estimator`.
 *
 * Postcondiciones:
 * - Actualiza botones segmentados, slider, checkboxes, rango de precios, desglose y entregables.
 */
function renderEstimator({ animate = false } = {}) {
  const profile = getActiveProfile();
  const estCfg = profile.estimator;

  document.getElementById('est-g1-label').textContent = estCfg.g1Label;
  document.getElementById('est-g2-label').textContent = estCfg.g2Label;
  document.getElementById('est-range-label').textContent = estCfg.rangeLabel;
  document.getElementById('est-addon-1-text').textContent = estCfg.addon1Label;
  document.getElementById('est-addon-2-text').textContent = estCfg.addon2Label;

  const g1Container = document.getElementById('est-g1-buttons');
  g1Container.className = 'segmented-group';
  g1Container.innerHTML = estCfg.g1Options
    .map(
      (opt) => `<button
        type="button"
        class="seg-btn ${state.estimator.g1 === opt.id ? 'is-active' : ''}"
        data-est-g1="${escapeHtml(opt.id)}"
      >${escapeHtml(opt.label)}</button>`
    )
    .join('');

  const g2Container = document.getElementById('est-g2-buttons');
  g2Container.className = estCfg.g2FourCols ? 'segmented-group segmented-group--four' : 'segmented-group';
  g2Container.innerHTML = estCfg.g2Options
    .map(
      (opt) => `<button
        type="button"
        class="seg-btn ${state.estimator.g2 === opt.id ? 'is-active' : ''}"
        data-est-g2="${escapeHtml(opt.id)}"
      >${escapeHtml(opt.label)}</button>`
    )
    .join('');

  const rangeInput = document.getElementById('est-range-input');
  rangeInput.min = String(estCfg.rangeMin);
  rangeInput.max = String(estCfg.rangeMax);
  rangeInput.step = String(estCfg.rangeStep);
  rangeInput.value = String(state.estimator.rangeVal);

  document.getElementById('est-range-badge').textContent = estCfg.formatRange(state.estimator.rangeVal);
  document.getElementById('est-addon-1').checked = Boolean(state.estimator.addon1);
  document.getElementById('est-addon-2').checked = Boolean(state.estimator.addon2);

  const result = estCfg.calculate(state.estimator);
  const priceEl = document.getElementById('est-price-range');
  if (priceEl) {
    priceEl.textContent = `${formatArs(result.min)} – ${formatArs(result.max)}`;
    if (animate) {
      priceEl.classList.remove('is-updated');
      void priceEl.offsetWidth;
      priceEl.classList.add('is-updated');
    }
  }
  document.getElementById('est-price-note').textContent = result.unitNote;

  document.getElementById('est-breakdown').innerHTML = result.breakdown
    .map(
      (row) => `
      <div class="estimator-breakdown__row">
        <span>${escapeHtml(row.k)}</span>
        <strong>${escapeHtml(row.v)}</strong>
      </div>`
    )
    .join('');

  document.getElementById('est-deliverables').innerHTML = result.deliverables
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');
}

function renderBookingSelectors() {
  const profile = getActiveProfile();

  const typeSelect = document.getElementById('booking-type');
  if (typeSelect) {
    typeSelect.innerHTML = profile.booking.types
      .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
      .join('');
  }

  const modalitySelect = document.getElementById('booking-modality');
  if (modalitySelect) {
    modalitySelect.innerHTML = profile.booking.modalities
      .map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`)
      .join('');
  }
}

function renderDatesAndSlots() {
  const profile = getActiveProfile();
  const datesEl = document.getElementById('booking-dates');
  const slotsEl = document.getElementById('booking-slots');
  if (!datesEl || !slotsEl) return;

  if (!state.selectedDateIso && state.upcomingDates.length > 0) {
    state.selectedDateIso = state.upcomingDates[0].iso;
  }

  datesEl.innerHTML = state.upcomingDates
    .map(
      (day) => `<button
        type="button"
        class="date-btn ${state.selectedDateIso === day.iso ? 'is-active' : ''}"
        data-date-iso="${escapeHtml(day.iso)}"
      >
        <span class="date-btn__day">${escapeHtml(day.dayShort)}</span>
        <span class="date-btn__num">${escapeHtml(day.numLabel)}</span>
      </button>`
    )
    .join('');

  const slots = profile.booking.slots;
  if (!state.selectedSlot || isSlotOccupied(state.selectedDateIso, state.selectedSlot)) {
    const firstFree = slots.find((s) => !isSlotOccupied(state.selectedDateIso, s));
    state.selectedSlot = firstFree || '';
  }

  slotsEl.innerHTML = slots
    .map((slot) => {
      const occupied = isSlotOccupied(state.selectedDateIso, slot);
      const active = !occupied && state.selectedSlot === slot;
      return `<button
        type="button"
        class="slot-btn ${active ? 'is-active' : ''}"
        data-slot="${escapeHtml(slot)}"
        ${occupied ? 'disabled' : ''}
      >${escapeHtml(slot)}</button>`;
    })
    .join('');
}

/**
 * Construye el mensaje de WhatsApp para confirmar la reserva seleccionada.
 *
 * Precondiciones:
 * - `booking` es un objeto de turno válido creado en la sesión actual o recuperado de localStorage.
 *
 * Postcondiciones:
 * - Devuelve el texto listo para pasar a `buildWhatsAppUrl`.
 */
function buildBookingWhatsAppMessage(booking) {
  const profile = getActiveProfile();
  const lines = [
    `Hola equipo de ${profile.brandName}, confirmo mi turno reservado desde la web:`,
    `Código de reserva: ${booking.code}`,
    `Motivo: ${booking.type}`,
    `Fecha y hora: ${booking.dateLabel} a las ${booking.slot} h`,
    `Modalidad: ${booking.modality}`,
    `Nombre: ${booking.clientName}`,
    `Teléfono: ${booking.clientPhone}`,
    `Correo: ${booking.clientEmail}`
  ];

  if (booking.clientExtra) {
    lines.push(`${profile.booking.extraLabel}: ${booking.clientExtra}`);
  }
  if (booking.notes) {
    lines.push(`Notas: ${booking.notes}`);
  }

  return lines.join('\n');
}

function renderReceiptAndHistory({ animate = false } = {}) {
  const profile = getActiveProfile();
  const receiptCard = document.getElementById('receipt-card');
  const placeholder = document.getElementById('receipt-placeholder');
  const recentList = document.getElementById('recent-bookings');
  const resetBtn = document.getElementById('btn-reset-bookings');

  const activeBooking = state.bookings.find((b) => b.id === state.activeReceiptId) || state.bookings[0] || null;
  state.activeReceiptId = activeBooking ? activeBooking.id : null;

  if (activeBooking) {
    receiptCard.hidden = false;
    placeholder.hidden = true;

    document.getElementById('receipt-title').textContent = `${profile.brandName}`;
    document.getElementById('receipt-code').textContent = activeBooking.code;

    const rows = [
      { k: 'Motivo', v: activeBooking.type },
      { k: 'Fecha', v: activeBooking.dateLabel },
      { k: 'Horario', v: `${activeBooking.slot} h` },
      { k: 'Modalidad', v: activeBooking.modality },
      { k: 'Solicitante', v: activeBooking.clientName },
      { k: 'Contacto', v: `${activeBooking.clientPhone} · ${activeBooking.clientEmail}` }
    ];
    if (activeBooking.clientExtra) {
      rows.push({ k: profile.booking.extraLabel, v: activeBooking.clientExtra });
    }
    if (activeBooking.notes) {
      rows.push({ k: 'Notas', v: activeBooking.notes });
    }

    document.getElementById('receipt-rows').innerHTML = rows
      .map(
        (r) => `
        <div class="receipt-row">
          <span class="receipt-row__k">${escapeHtml(r.k)}</span>
          <span class="receipt-row__v">${escapeHtml(r.v)}</span>
        </div>`
      )
      .join('');

    const waLink = document.getElementById('receipt-wa-link');
    waLink.setAttribute('href', buildWhatsAppUrl(buildBookingWhatsAppMessage(activeBooking)));

    if (animate) {
      receiptCard.classList.remove('is-confirmed');
      void receiptCard.offsetWidth;
      receiptCard.classList.add('is-confirmed');
    }
  } else {
    receiptCard.hidden = true;
    placeholder.hidden = false;
  }

  if (resetBtn) {
    resetBtn.hidden = state.bookings.length === 0;
  }

  if (recentList) {
    if (state.bookings.length === 0) {
      recentList.innerHTML =
        '<p style="font-size: 0.85rem; color: var(--site-ink-subtle)">Todavía no hay turnos registrados para este rubro.</p>';
    } else {
      recentList.innerHTML = state.bookings
        .map(
          (item) => `
          <div class="recent-item">
            <div>
              <div class="recent-item__title">${escapeHtml(item.type)}</div>
              <div class="recent-item__meta">${escapeHtml(item.code)} · ${escapeHtml(item.dateLabel)} · ${escapeHtml(
                item.slot
              )} h</div>
            </div>
            <button
              type="button"
              class="site-btn site-btn--outline site-btn--sm"
              data-view-receipt="${escapeHtml(item.id)}"
            >
              Ver comprobante
            </button>
          </div>`
        )
        .join('');
    }
  }
}

/**
 * Valida y registra una nueva reserva de consulta en la agenda del rubro activo.
 *
 * Precondiciones:
 * - El formulario `#booking-form` fue enviado por el usuario.
 *
 * Postcondiciones:
 * - Si los datos son válidos, crea el turno, lo persiste por rubro en localStorage,
 *   bloquea el horario en pantalla y muestra el comprobante inmediato con enlace WhatsApp.
 */
function handleBookingSubmit(event) {
  event.preventDefault();

  const feedback = document.getElementById('booking-feedback');
  const setError = (msg) => {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.hidden = false;
  };

  if (feedback) feedback.hidden = true;

  const clientName = document.getElementById('client-name').value.trim();
  const clientPhone = document.getElementById('client-phone').value.trim();
  const clientEmail = document.getElementById('client-email').value.trim();
  const clientExtra = document.getElementById('client-extra').value.trim();
  const notes = document.getElementById('client-notes').value.trim();
  const type = document.getElementById('booking-type').value;
  const modality = document.getElementById('booking-modality').value;

  if (!state.selectedDateIso || !state.selectedSlot) {
    setError('Elegí un día hábil y un horario disponible antes de confirmar.');
    return;
  }

  if (isSlotOccupied(state.selectedDateIso, state.selectedSlot)) {
    setError('Ese horario ya fue tomado. Elegí otra franja disponible.');
    renderDatesAndSlots();
    return;
  }

  if (clientName.length < 3) {
    setError('Ingresá tu nombre y apellido para emitir el comprobante.');
    return;
  }

  if (clientPhone.replace(/\D/g, '').length < 8) {
    setError('Ingresá un teléfono o WhatsApp válido de al menos 8 dígitos.');
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    setError('Ingresá un correo electrónico válido.');
    return;
  }

  const profile = getActiveProfile();
  const dayObj = state.upcomingDates.find((d) => d.iso === state.selectedDateIso);
  const codeNum = Math.floor(1000 + Math.random() * 9000);

  const newBooking = {
    id: `bk_${Date.now()}`,
    code: `${profile.codePrefix}-${codeNum}`,
    type,
    modality,
    dateIso: state.selectedDateIso,
    dateLabel: dayObj ? dayObj.fullLabel : state.selectedDateIso,
    slot: state.selectedSlot,
    clientName,
    clientPhone,
    clientEmail,
    clientExtra,
    notes
  };

  state.bookings = [newBooking, ...state.bookings].slice(0, 8);
  state.activeReceiptId = newBooking.id;
  persistRubroBookings();

  renderDatesAndSlots();
  renderReceiptAndHistory({ animate: true });
  showToast(`Turno ${newBooking.code} confirmado en pantalla.`);
}

/**
 * Cambia íntegramente el rubro profesional del sitio institucional simulado.
 *
 * Precondiciones:
 * - `nextRubroId` existe en `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Actualiza tema visual, fotografía del estudio con zoom-settle, servicios, parámetros del estimador,
 *   tipos de consulta y agenda persistida del rubro.
 */
function switchRubro(nextRubroId, notify = true, isInitial = false) {
  if (!RUBRO_PROFILES[nextRubroId]) return;

  state.rubroId = nextRubroId;
  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });

  const profile = getActiveProfile();
  state.activeServiceId = profile.services[0].id;
  state.estimator = { ...profile.estimator.defaultState };
  state.selectedDateIso = state.upcomingDates[0]?.iso || '';
  state.selectedSlot = '';

  loadRubroBookings(nextRubroId);

  const selectEl = document.getElementById('rubro-select');
  if (selectEl) selectEl.value = nextRubroId;

  const feedback = document.getElementById('booking-feedback');
  if (feedback) feedback.hidden = true;

  renderIdentityAndHero(isInitial);
  renderServices({ animate: !isInitial });
  renderEstimator({ animate: !isInitial });
  renderBookingSelectors();
  renderDatesAndSlots();
  renderReceiptAndHistory({ animate: false });

  if (notify) {
    showToast(`Rubro activo: ${profile.brandName} (${profile.rubroLabel})`);
  }
}

function bindEvents() {
  document.getElementById('rubro-select')?.addEventListener('change', (event) => {
    switchRubro(event.target.value, true, false);
  });

  document.getElementById('service-tabs-bar')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-service-id]');
    if (!btn) return;
    state.activeServiceId = btn.getAttribute('data-service-id');
    renderServices({ animate: true });
  });

  document.getElementById('svc-load-estimator')?.addEventListener('click', () => {
    const profile = getActiveProfile();
    const svc = profile.services.find((s) => s.id === state.activeServiceId);
    if (!svc) return;
    state.estimator = { ...svc.preset };
    renderEstimator({ animate: true });
    document.getElementById('estimador')?.scrollIntoView({ behavior: 'smooth' });
    showToast(`Escenario "${svc.tabTitle}" cargado en el estimador.`);
  });

  document.getElementById('svc-go-booking')?.addEventListener('click', () => {
    const profile = getActiveProfile();
    const svc = profile.services.find((s) => s.id === state.activeServiceId);
    if (!svc) return;
    const typeSelect = document.getElementById('booking-type');
    if (typeSelect) typeSelect.value = svc.bookingType;
    document.getElementById('turnos')?.scrollIntoView({ behavior: 'smooth' });
  });

  document.getElementById('est-g1-buttons')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-est-g1]');
    if (!btn) return;
    state.estimator.g1 = btn.getAttribute('data-est-g1');
    renderEstimator({ animate: true });
  });

  document.getElementById('est-g2-buttons')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-est-g2]');
    if (!btn) return;
    state.estimator.g2 = btn.getAttribute('data-est-g2');
    renderEstimator({ animate: true });
  });

  document.getElementById('est-range-input')?.addEventListener('input', (event) => {
    state.estimator.rangeVal = Number(event.target.value);
    renderEstimator({ animate: false });
  });

  document.getElementById('est-addon-1')?.addEventListener('change', (event) => {
    state.estimator.addon1 = event.target.checked;
    renderEstimator({ animate: true });
  });

  document.getElementById('est-addon-2')?.addEventListener('change', (event) => {
    state.estimator.addon2 = event.target.checked;
    renderEstimator({ animate: true });
  });

  document.getElementById('btn-copy-estimate')?.addEventListener('click', () => {
    const profile = getActiveProfile();
    const result = profile.estimator.calculate(state.estimator);
    const notesEl = document.getElementById('client-notes');
    if (notesEl) {
      notesEl.value = result.summaryText;
    }
    document.getElementById('turnos')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Estimación copiada en el formulario de consulta.');
  });

  document.getElementById('booking-dates')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-date-iso]');
    if (!btn) return;
    state.selectedDateIso = btn.getAttribute('data-date-iso');
    state.selectedSlot = '';
    renderDatesAndSlots();
  });

  document.getElementById('booking-slots')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-slot]');
    if (!btn || btn.disabled) return;
    state.selectedSlot = btn.getAttribute('data-slot');
    renderDatesAndSlots();
  });

  document.getElementById('booking-form')?.addEventListener('submit', handleBookingSubmit);

  document.getElementById('recent-bookings')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-view-receipt]');
    if (!btn) return;
    state.activeReceiptId = btn.getAttribute('data-view-receipt');
    renderReceiptAndHistory({ animate: true });
  });

  document.getElementById('btn-reset-bookings')?.addEventListener('click', () => {
    state.bookings = resetDemoState(STORAGE_PREFIX + state.rubroId, () => []);
    state.activeReceiptId = null;
    renderDatesAndSlots();
    renderReceiptAndHistory({ animate: false });
    showToast('Agenda de prueba limpiada para este rubro.');
  });
}

function init() {
  hydrateStaticWhatsAppLinks(document);
  initScrollProgress();
  state.upcomingDates = buildUpcomingWeekdays(8);

  const params = new URLSearchParams(window.location.search);
  const queryRubro = params.get('rubro');
  const savedActive = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    queryRubro && RUBRO_PROFILES[queryRubro]
      ? queryRubro
      : savedActive && RUBRO_PROFILES[savedActive.rubroId]
        ? savedActive.rubroId
        : DEFAULT_RUBRO_ID;

  bindEvents();
  switchRubro(initialRubro, false, true);
}

init();
