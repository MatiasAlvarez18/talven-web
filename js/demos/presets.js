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
