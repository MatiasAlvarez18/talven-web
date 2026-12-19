/**
 * Rubros preconfigurados para demostrar la adaptabilidad de los sistemas de gestión TALVEN.
 */

export const RUBRO_PRESETS = Object.freeze({
  ferreteria: {
    id: 'ferreteria',
    label: 'Ferretería y Construcción',
    businessName: 'Ferretería Técnica del Sur',
    unitLabel: 'unidad',
    categories: ['Herramientas', 'Electricidad', 'Fijaciones', 'Pinturería', 'Plomería'],
    products: [
      { id: 'PRD-101', sku: 'FER-001', nombre: 'Taladro percutor 750W', categoria: 'Herramientas', precio: 98500, costo: 64000, stock: 14, minimo: 5, proveedor: 'Herramientas Andinas S.A.' },
      { id: 'PRD-102', sku: 'FER-002', nombre: 'Amoladora angular 115mm', categoria: 'Herramientas', precio: 76200, costo: 49500, stock: 3, minimo: 6, proveedor: 'Herramientas Andinas S.A.' },
      { id: 'PRD-103', sku: 'ELE-014', nombre: 'Cable unipolar 2.5mm (rollo 100m)', categoria: 'Electricidad', precio: 62400, costo: 43000, stock: 22, minimo: 10, proveedor: 'ElectroNorte Distribuidora' },
      { id: 'PRD-104', sku: 'ELE-022', nombre: 'Llave térmica bipolar 20A', categoria: 'Electricidad', precio: 11800, costo: 7200, stock: 4, minimo: 12, proveedor: 'ElectroNorte Distribuidora' },
      { id: 'PRD-105', sku: 'FIJ-008', nombre: 'Caja tornillos autoperforantes x500', categoria: 'Fijaciones', precio: 14900, costo: 9100, stock: 38, minimo: 15, proveedor: 'Metalmecánica Litoral' },
      { id: 'PRD-106', sku: 'PIN-031', nombre: 'Látex interior lavable 20L blanco', categoria: 'Pinturería', precio: 84000, costo: 56000, stock: 9, minimo: 6, proveedor: 'Pinturas del Plata' },
      { id: 'PRD-107', sku: 'PLO-019', nombre: 'Llave esférica bronce 3/4', categoria: 'Plomería', precio: 16500, costo: 10200, stock: 2, minimo: 8, proveedor: 'Sanitarios Roca Sur' }
    ],
    contacts: [
      { id: 'CNT-01', nombre: 'Obras Civiles Berazategui SRL', tipo: 'Cliente', telefono: '11 4521-8890', correo: 'compras@obrasberazategui.com.ar', saldo: 145000 },
      { id: 'CNT-02', nombre: 'Estudio Arq. Méndez y Asoc.', tipo: 'Cliente', telefono: '11 5390-2214', correo: 'admin@mendezarq.com.ar', saldo: 0 },
      { id: 'CNT-03', nombre: 'Herramientas Andinas S.A.', tipo: 'Proveedor', telefono: '11 4778-1102', correo: 'pedidos@andinas.com.ar', saldo: -320000 },
      { id: 'CNT-04', nombre: 'ElectroNorte Distribuidora', tipo: 'Proveedor', telefono: '11 4205-6640', correo: 'ventas@electronorte.com.ar', saldo: -95000 }
    ],
    sales: [
      { id: 'VTA-2041', fecha: '2026-12-16', cliente: 'Obras Civiles Berazategui SRL', detalle: 'Taladro percutor 750W (x2)', medioPago: 'Transferencia', total: 197000 },
      { id: 'VTA-2042', fecha: '2026-12-17', cliente: 'Consumidor Final', detalle: 'Cable unipolar 2.5mm (x1), Llave térmica (x3)', medioPago: 'Tarjeta débito', total: 97800 },
      { id: 'VTA-2043', fecha: '2026-12-18', cliente: 'Estudio Arq. Méndez y Asoc.', detalle: 'Látex interior lavable 20L (x3)', medioPago: 'Cuenta corriente', total: 252000 },
      { id: 'VTA-2044', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Caja tornillos autoperforantes (x2)', medioPago: 'Efectivo', total: 29800 }
    ]
  },

  indumentaria: {
    id: 'indumentaria',
    label: 'Indumentaria y Calzado',
    businessName: 'Casa Norte Indumentaria',
    unitLabel: 'prenda',
    categories: ['Abrigos', 'Camisas', 'Pantalones', 'Calzado', 'Accesorios'],
    products: [
      { id: 'PRD-201', sku: 'ABR-104', nombre: 'Campera gabardina impermeable M', categoria: 'Abrigos', precio: 118000, costo: 62000, stock: 11, minimo: 5, proveedor: 'Textil Palermo S.A.' },
      { id: 'PRD-202', sku: 'CAM-210', nombre: 'Camisa lino lavado crudo L', categoria: 'Camisas', precio: 54000, costo: 27500, stock: 3, minimo: 8, proveedor: 'Hilandería del Centro' },
      { id: 'PRD-203', sku: 'PAN-305', nombre: 'Pantalón chino corte recto 42', categoria: 'Pantalones', precio: 64500, costo: 34000, stock: 19, minimo: 8, proveedor: 'Textil Palermo S.A.' },
      { id: 'PRD-204', sku: 'CAL-402', nombre: 'Borcego cuero vacuno negro 41', categoria: 'Calzado', precio: 132000, costo: 74000, stock: 4, minimo: 6, proveedor: 'Curtiembre Boedo' },
      { id: 'PRD-205', sku: 'ACC-512', nombre: 'Cinturón cuero curtido vegetal', categoria: 'Accesorios', precio: 26800, costo: 12900, stock: 27, minimo: 10, proveedor: 'Curtiembre Boedo' },
      { id: 'PRD-206', sku: 'CAM-218', nombre: 'Remera algodón pima azul petróleo M', categoria: 'Camisas', precio: 31500, costo: 15200, stock: 2, minimo: 12, proveedor: 'Hilandería del Centro' }
    ],
    contacts: [
      { id: 'CNT-11', nombre: 'Showroom Recoleta Mayorista', tipo: 'Cliente', telefono: '11 6120-9045', correo: 'compras@showroomrecoleta.com.ar', saldo: 280000 },
      { id: 'CNT-12', nombre: 'Valentina Sosa', tipo: 'Cliente', telefono: '11 3348-7712', correo: 'valentina.sosa@mail.com', saldo: 0 },
      { id: 'CNT-13', nombre: 'Textil Palermo S.A.', tipo: 'Proveedor', telefono: '11 4832-4410', correo: 'comercial@textilpalermo.com.ar', saldo: -410000 },
      { id: 'CNT-14', nombre: 'Curtiembre Boedo', tipo: 'Proveedor', telefono: '11 4921-1580', correo: 'pedidos@curtiembreboedo.com.ar', saldo: -185000 }
    ],
    sales: [
      { id: 'VTA-3011', fecha: '2026-12-16', cliente: 'Showroom Recoleta Mayorista', detalle: 'Camisa lino lavado crudo (x4)', medioPago: 'Transferencia', total: 216000 },
      { id: 'VTA-3012', fecha: '2026-12-17', cliente: 'Valentina Sosa', detalle: 'Campera gabardina impermeable (x1)', medioPago: 'Tarjeta crédito', total: 118000 },
      { id: 'VTA-3013', fecha: '2026-12-18', cliente: 'Consumidor Final', detalle: 'Borcego cuero vacuno (x1), Cinturón (x1)', medioPago: 'Tarjeta débito', total: 158800 },
      { id: 'VTA-3014', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Pantalón chino corte recto (x2)', medioPago: 'Efectivo', total: 129000 }
    ]
  },

  distribuidora: {
    id: 'distribuidora',
    label: 'Distribuidora y Mayorista',
    businessName: 'Distribuidora Valle Central',
    unitLabel: 'bulto',
    categories: ['Almacén', 'Bebidas', 'Limpieza', 'Refrigerados', 'Descartables'],
    products: [
      { id: 'PRD-301', sku: 'ALM-010', nombre: 'Aceite girasol 900ml (caja x15)', categoria: 'Almacén', precio: 42500, costo: 33200, stock: 46, minimo: 20, proveedor: 'Molinos del Paraná' },
      { id: 'PRD-302', sku: 'ALM-014', nombre: 'Yerba mate tradicional 500g (pack x10)', categoria: 'Almacén', precio: 26800, costo: 20400, stock: 9, minimo: 18, proveedor: 'Cooperativa Misionera' },
      { id: 'PRD-303', sku: 'BEB-102', nombre: 'Agua mineral sin gas 2L (pack x6)', categoria: 'Bebidas', precio: 9600, costo: 6900, stock: 84, minimo: 30, proveedor: 'Manantiales Andinos' },
      { id: 'PRD-304', sku: 'LIM-205', nombre: 'Detergente concentrado 5L (bidón x4)', categoria: 'Limpieza', precio: 31200, costo: 22800, stock: 6, minimo: 12, proveedor: 'Química Oeste SRL' },
      { id: 'PRD-305', sku: 'REF-301', nombre: 'Queso cremoso horma 4kg', categoria: 'Refrigerados', precio: 38900, costo: 29500, stock: 15, minimo: 10, proveedor: 'Lácteos Tandil' },
      { id: 'PRD-306', sku: 'DES-408', nombre: 'Bandeja térmica 103 (bolsa x200)', categoria: 'Descartables', precio: 18400, costo: 12700, stock: 4, minimo: 15, proveedor: 'Envases Sur S.A.' }
    ],
    contacts: [
      { id: 'CNT-21', nombre: 'Autoservicio La Esquina', tipo: 'Cliente', telefono: '11 4652-3310', correo: 'pedidos@laesquina.com.ar', saldo: 312000 },
      { id: 'CNT-22', nombre: 'Restaurante Puerto Nuevo', tipo: 'Cliente', telefono: '11 4312-7745', correo: 'cocina@puertonuevo.com.ar', saldo: 89000 },
      { id: 'CNT-23', nombre: 'Molinos del Paraná', tipo: 'Proveedor', telefono: '341 445-8900', correo: 'despacho@molinosparana.com.ar', saldo: -840000 },
      { id: 'CNT-24', nombre: 'Lácteos Tandil', tipo: 'Proveedor', telefono: '249 442-1120', correo: 'ventas@lacteostandil.com.ar', saldo: -260000 }
    ],
    sales: [
      { id: 'VTA-4051', fecha: '2026-12-16', cliente: 'Autoservicio La Esquina', detalle: 'Aceite girasol caja x15 (x6), Yerba pack (x4)', medioPago: 'Cuenta corriente', total: 362200 },
      { id: 'VTA-4052', fecha: '2026-12-17', cliente: 'Restaurante Puerto Nuevo', detalle: 'Queso cremoso horma (x5), Detergente bidón (x2)', medioPago: 'Transferencia', total: 256900 },
      { id: 'VTA-4053', fecha: '2026-12-18', cliente: 'Autoservicio La Esquina', detalle: 'Agua mineral pack x6 (x15)', medioPago: 'Transferencia', total: 144000 },
      { id: 'VTA-4054', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Bandeja térmica bolsa x200 (x3)', medioPago: 'Efectivo', total: 55200 }
    ]
  },

  gastronomia: {
    id: 'gastronomia',
    label: 'Gastronomía y Cafetería',
    businessName: 'Almacén & Café del Molino',
    unitLabel: 'unidad',
    categories: ['Café de Especialidad', 'Panadería', 'Pastelería', 'Bebidas', 'Insumos'],
    products: [
      { id: 'PRD-401', sku: 'CAF-001', nombre: 'Café en grano origen Colombia 1kg', categoria: 'Café de Especialidad', precio: 46500, costo: 28000, stock: 18, minimo: 8, proveedor: 'Tostadores del Sur' },
      { id: 'PRD-402', sku: 'CAF-002', nombre: 'Café molido blend casa 250g', categoria: 'Café de Especialidad', precio: 14200, costo: 8400, stock: 5, minimo: 12, proveedor: 'Tostadores del Sur' },
      { id: 'PRD-403', sku: 'PAN-010', nombre: 'Pan de campo masa madre 900g', categoria: 'Panadería', precio: 6800, costo: 2900, stock: 24, minimo: 10, proveedor: 'Horno Propio / Harinas Pampeanas' },
      { id: 'PRD-404', sku: 'PAS-021', nombre: 'Caja de 6 medialunas de manteca', categoria: 'Pastelería', precio: 7400, costo: 3400, stock: 4, minimo: 10, proveedor: 'Horno Propio / Lácteos Tandil' },
      { id: 'PRD-405', sku: 'BEB-015', nombre: 'Jugo exprimido natural botella 500ml', categoria: 'Bebidas', precio: 4900, costo: 2100, stock: 30, minimo: 12, proveedor: 'Cítricos Entre Ríos' },
      { id: 'PRD-406', sku: 'INS-030', nombre: 'Vasos térmicos 12oz con tapa (pack x100)', categoria: 'Insumos', precio: 22900, costo: 15800, stock: 3, minimo: 8, proveedor: 'Envases Sur S.A.' }
    ],
    contacts: [
      { id: 'CNT-31', nombre: 'Oficinas Cowork Palermo', tipo: 'Cliente', telefono: '11 5422-1908', correo: 'compras@coworkpalermo.com.ar', saldo: 93000 },
      { id: 'CNT-32', nombre: 'Estudio Creativo Bruma', tipo: 'Cliente', telefono: '11 4781-3304', correo: 'admin@brumaestudio.com.ar', saldo: 0 },
      { id: 'CNT-33', nombre: 'Tostadores del Sur', tipo: 'Proveedor', telefono: '11 4951-6720', correo: 'pedidos@tostadoresdelsur.com.ar', saldo: -240000 },
      { id: 'CNT-34', nombre: 'Cítricos Entre Ríos', tipo: 'Proveedor', telefono: '345 421-9040', correo: 'logistica@citricosentrerios.com.ar', saldo: -68000 }
    ],
    sales: [
      { id: 'VTA-5011', fecha: '2026-12-16', cliente: 'Oficinas Cowork Palermo', detalle: 'Café en grano origen Colombia 1kg (x4)', medioPago: 'Transferencia', total: 186000 },
      { id: 'VTA-5012', fecha: '2026-12-17', cliente: 'Consumidor Final', detalle: 'Pan masa madre (x2), Medialunas x6 (x2)', medioPago: 'Tarjeta débito', total: 28400 },
      { id: 'VTA-5013', fecha: '2026-12-18', cliente: 'Estudio Creativo Bruma', detalle: 'Café molido 250g (x6), Jugo 500ml (x6)', medioPago: 'Transferencia', total: 114600 },
      { id: 'VTA-5014', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Café molido 250g (x2), Pan masa madre (x1)', medioPago: 'Efectivo', total: 35200 }
    ]
  },

  repuestos: {
    id: 'repuestos',
    label: 'Repuestos y Lubricentro',
    businessName: 'Autopartes Ruta Sur',
    unitLabel: 'pieza',
    categories: ['Lubricantes', 'Filtros', 'Frenos', 'Encendido', 'Baterías'],
    products: [
      { id: 'PRD-501', sku: 'LUB-101', nombre: 'Aceite sintético 5W-30 bidón 4L', categoria: 'Lubricantes', precio: 58900, costo: 39200, stock: 26, minimo: 10, proveedor: 'Lubricantes Austral S.A.' },
      { id: 'PRD-502', sku: 'FIL-204', nombre: 'Kit filtros aceite y aire línea mediana', categoria: 'Filtros', precio: 27400, costo: 16800, stock: 4, minimo: 12, proveedor: 'Filtros Córdoba SRL' },
      { id: 'PRD-503', sku: 'FRE-310', nombre: 'Juego pastillas de freno delanteras', categoria: 'Frenos', precio: 49800, costo: 31500, stock: 13, minimo: 6, proveedor: 'Frenar Industrial' },
      { id: 'PRD-504', sku: 'ENC-402', nombre: 'Juego 4 bujías iridio alta duración', categoria: 'Encendido', precio: 44200, costo: 28900, stock: 3, minimo: 8, proveedor: 'ElectroAuto Buenos Aires' },
      { id: 'PRD-505', sku: 'BAT-501', nombre: 'Batería 12x65 libre mantenimiento', categoria: 'Baterías', precio: 148000, costo: 104000, stock: 9, minimo: 5, proveedor: 'Acumuladores del Plata' },
      { id: 'PRD-506', sku: 'LUB-118', nombre: 'Líquido refrigerante orgánico 5L', categoria: 'Lubricantes', precio: 19600, costo: 11800, stock: 34, minimo: 12, proveedor: 'Lubricantes Austral S.A.' }
    ],
    contacts: [
      { id: 'CNT-41', nombre: 'Taller Mecánico Avellaneda', tipo: 'Cliente', telefono: '11 4201-7410', correo: 'repuestos@talleravellaneda.com.ar', saldo: 215000 },
      { id: 'CNT-42', nombre: 'Flota Logística Quilmes', tipo: 'Cliente', telefono: '11 4253-8920', correo: 'mantenimiento@flotaquilmes.com.ar', saldo: 148000 },
      { id: 'CNT-43', nombre: 'Lubricantes Austral S.A.', tipo: 'Proveedor', telefono: '11 4302-5510', correo: 'mayorista@austral.com.ar', saldo: -520000 },
      { id: 'CNT-44', nombre: 'Acumuladores del Plata', tipo: 'Proveedor', telefono: '11 4651-2280', correo: 'despacho@acumuladoresplata.com.ar', saldo: -310000 }
    ],
    sales: [
      { id: 'VTA-6021', fecha: '2026-12-16', cliente: 'Taller Mecánico Avellaneda', detalle: 'Aceite sintético 5W-30 (x4), Kit filtros (x4)', medioPago: 'Cuenta corriente', total: 345200 },
      { id: 'VTA-6022', fecha: '2026-12-17', cliente: 'Flota Logística Quilmes', detalle: 'Batería 12x65 (x2)', medioPago: 'Transferencia', total: 296000 },
      { id: 'VTA-6023', fecha: '2026-12-18', cliente: 'Consumidor Final', detalle: 'Pastillas de freno delanteras (x1), Refrigerante 5L (x1)', medioPago: 'Tarjeta crédito', total: 69400 },
      { id: 'VTA-6024', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Juego 4 bujías iridio (x1)', medioPago: 'Tarjeta débito', total: 44200 }
    ]
  },

  farmacia: {
    id: 'farmacia',
    label: 'Perfumería y Cuidado Personal',
    businessName: 'Botánica & Cuidado Belgrano',
    unitLabel: 'envase',
    categories: ['Dermocosmética', 'Capilar', 'Fragancias', 'Solar', 'Accesorios'],
    products: [
      { id: 'PRD-601', sku: 'DER-011', nombre: 'Sérum hidratante ácido hialurónico 30ml', categoria: 'Dermocosmética', precio: 36800, costo: 21500, stock: 16, minimo: 6, proveedor: 'Laboratorio Piel Austral' },
      { id: 'PRD-602', sku: 'DER-019', nombre: 'Gel de limpieza facial neutro 200ml', categoria: 'Dermocosmética', precio: 19400, costo: 11200, stock: 4, minimo: 10, proveedor: 'Laboratorio Piel Austral' },
      { id: 'PRD-603', sku: 'SOL-104', nombre: 'Protector solar FPS 50 toque seco 50ml', categoria: 'Solar', precio: 29900, costo: 18400, stock: 3, minimo: 12, proveedor: 'Distribuidora DermoSur' },
      { id: 'PRD-604', sku: 'CAP-208', nombre: 'Shampoo fortificante sin sulfatos 400ml', categoria: 'Capilar', precio: 16200, costo: 9400, stock: 29, minimo: 10, proveedor: 'Cosmética Natural Río' },
      { id: 'PRD-605', sku: 'FRA-302', nombre: 'Eau de parfum cedro y bergamota 100ml', categoria: 'Fragancias', precio: 74500, costo: 43000, stock: 8, minimo: 4, proveedor: 'Casa Aromas Buenos Aires' },
      { id: 'PRD-606', sku: 'ACC-405', nombre: 'Cepillo cerdas naturales madera', categoria: 'Accesorios', precio: 12800, costo: 6900, stock: 21, minimo: 8, proveedor: 'Cosmética Natural Río' }
    ],
    contacts: [
      { id: 'CNT-51', nombre: 'Centro Estético Núñez', tipo: 'Cliente', telefono: '11 4702-9810', correo: 'insumos@esteticonunez.com.ar', saldo: 165000 },
      { id: 'CNT-52', nombre: 'Carolina Peralta', tipo: 'Cliente', telefono: '11 6091-4430', correo: 'c.peralta@mail.com', saldo: 0 },
      { id: 'CNT-53', nombre: 'Laboratorio Piel Austral', tipo: 'Proveedor', telefono: '11 4541-3200', correo: 'comercial@pielaustral.com.ar', saldo: -290000 },
      { id: 'CNT-54', nombre: 'Distribuidora DermoSur', tipo: 'Proveedor', telefono: '11 4823-1140', correo: 'pedidos@dermosur.com.ar', saldo: -175000 }
    ],
    sales: [
      { id: 'VTA-7031', fecha: '2026-12-16', cliente: 'Centro Estético Núñez', detalle: 'Sérum ácido hialurónico (x4), Gel limpieza (x4)', medioPago: 'Transferencia', total: 224800 },
      { id: 'VTA-7032', fecha: '2026-12-17', cliente: 'Carolina Peralta', detalle: 'Eau de parfum cedro 100ml (x1), Protector FPS 50 (x1)', medioPago: 'Tarjeta crédito', total: 104400 },
      { id: 'VTA-7033', fecha: '2026-12-18', cliente: 'Consumidor Final', detalle: 'Shampoo sin sulfatos (x2), Cepillo madera (x1)', medioPago: 'Tarjeta débito', total: 45200 },
      { id: 'VTA-7034', fecha: '2026-12-19', cliente: 'Consumidor Final', detalle: 'Protector solar FPS 50 (x2)', medioPago: 'Efectivo', total: 59800 }
    ]
  }
});

/**
 * Crea una copia profunda e independiente del estado inicial correspondiente a un rubro.
 *
 * Precondiciones:
 * - `rubroId` es una clave opcional de `RUBRO_PRESETS` (si no existe, se utiliza `'ferreteria'`).
 *
 * Postcondiciones:
 * - Devuelve un objeto mutable clonado listo para operaciones ABM sin mutar `RUBRO_PRESETS`.
 */
export function cloneRubroPreset(rubroId = 'ferreteria') {
  const source = RUBRO_PRESETS[rubroId] || RUBRO_PRESETS.ferreteria;
  return JSON.parse(JSON.stringify(source));
}

/**
 * Formatea un monto numérico en pesos argentinos sin decimales innecesarios.
 *
 * Precondiciones:
 * - `amount` es un número finito o convertible a número.
 *
 * Postcondiciones:
 * - Devuelve una cadena formateada con prefijo `$ ` y separadores de miles locales.
 */
export function formatARS(amount) {
  const numeric = Number(amount) || 0;
  return '$ ' + Math.round(numeric).toLocaleString('es-AR');
}
