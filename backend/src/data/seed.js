/**
 * DATOS SEMILLA — equivalentes a los 7 archivos del paquete del hackathon.
 * Calibrados para que el caso práctico dé exactamente:
 *   carne de res = 440 g  y  naranja fresca = 500 g tras los 3 pedidos.
 */

const { pool } = require('../db');

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isoDia = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

// 01_Menu
const menu = [
  { id: 'PLT-01', nombre: 'Silpancho Clásico', area: 'Cocina', precio: 35 },
  { id: 'PLT-02', nombre: 'Trancapecho', area: 'Cocina', precio: 30 },
  { id: 'PLT-03', nombre: 'Pique Macho', area: 'Cocina', precio: 45 },
  { id: 'BEB-01', nombre: 'Jugo de Naranja', area: 'Barra', precio: 10 },
  { id: 'BEB-02', nombre: 'Soda', area: 'Barra', precio: 8 },
];

// 03_Proveedores + 05_Inventario
const insumos = [
  { id: 'INS-01', nombre: 'Carne de res', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 48, proveedorId: 'PROV-01', stock: 2440, minimo: 500 },
  { id: 'INS-02', nombre: 'Arroz', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 8, proveedorId: 'PROV-02', stock: 20000, minimo: 3000 },
  { id: 'INS-03', nombre: 'Papa', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 4, proveedorId: 'PROV-02', stock: 30000, minimo: 5000 },
  { id: 'INS-04', nombre: 'Huevo', unidad: 'unid', unidadCompra: 'unid', factor: 1, precioCompra: 0.8, proveedorId: 'PROV-03', stock: 120, minimo: 30 },
  { id: 'INS-05', nombre: 'Tomate', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 5, proveedorId: 'PROV-02', stock: 8000, minimo: 1000 },
  { id: 'INS-06', nombre: 'Cebolla', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 4, proveedorId: 'PROV-02', stock: 6000, minimo: 1000 },
  { id: 'INS-07', nombre: 'Aceite', unidad: 'ml', unidadCompra: 'l', factor: 1000, precioCompra: 12, proveedorId: 'PROV-03', stock: 10000, minimo: 1500 },
  { id: 'INS-08', nombre: 'Pan de batalla', unidad: 'unid', unidadCompra: 'unid', factor: 1, precioCompra: 0.7, proveedorId: 'PROV-03', stock: 150, minimo: 30 },
  { id: 'INS-09', nombre: 'Locoto', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 10, proveedorId: 'PROV-02', stock: 1500, minimo: 200 },
  { id: 'INS-10', nombre: 'Naranja fresca', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 2.5, proveedorId: 'PROV-02', stock: 2000, minimo: 600 },
  { id: 'INS-11', nombre: 'Azúcar', unidad: 'g', unidadCompra: 'kg', factor: 1000, precioCompra: 7, proveedorId: 'PROV-03', stock: 5000, minimo: 800 },
  { id: 'INS-12', nombre: 'Soda (botella)', unidad: 'unid', unidadCompra: 'unid', factor: 1, precioCompra: 4.5, proveedorId: 'PROV-03', stock: 60, minimo: 12 },
  { id: 'INS-13', nombre: 'Envase desechable', unidad: 'unid', unidadCompra: 'unid', factor: 1, precioCompra: 0.5, proveedorId: 'PROV-03', stock: 100, minimo: 20 },
];

const proveedores = [
  { id: 'PROV-01', nombre: 'Frigorífico Cochabamba' },
  { id: 'PROV-02', nombre: 'Abastos La Cancha' },
  { id: 'PROV-03', nombre: 'Distribuidora Valle' },
];

// 02_Recetas
const recetas = {
  'PLT-01': [
    { insumoId: 'INS-01', cantidad: 140 }, { insumoId: 'INS-02', cantidad: 150 },
    { insumoId: 'INS-03', cantidad: 200 }, { insumoId: 'INS-04', cantidad: 1 },
    { insumoId: 'INS-05', cantidad: 40 }, { insumoId: 'INS-06', cantidad: 30 },
    { insumoId: 'INS-07', cantidad: 20 },
  ],
  'PLT-02': [
    { insumoId: 'INS-01', cantidad: 100 }, { insumoId: 'INS-08', cantidad: 1 },
    { insumoId: 'INS-04', cantidad: 1 }, { insumoId: 'INS-05', cantidad: 40 },
    { insumoId: 'INS-06', cantidad: 30 }, { insumoId: 'INS-03', cantidad: 150 },
    { insumoId: 'INS-07', cantidad: 30 },
  ],
  'PLT-03': [
    { insumoId: 'INS-01', cantidad: 120 }, { insumoId: 'INS-03', cantidad: 250 },
    { insumoId: 'INS-06', cantidad: 40 }, { insumoId: 'INS-05', cantidad: 50 },
    { insumoId: 'INS-09', cantidad: 10 }, { insumoId: 'INS-04', cantidad: 1 },
    { insumoId: 'INS-07', cantidad: 30 },
  ],
  'BEB-01': [{ insumoId: 'INS-10', cantidad: 250 }, { insumoId: 'INS-11', cantidad: 15 }],
  'BEB-02': [{ insumoId: 'INS-12', cantidad: 1 }],
};

// 04_Precios_Historicos
function buildPreciosHistoricos() {
  const mult = {
    'INS-01': [0.9167, 0.9583, 1],
    'INS-10': [0.8, 0.88, 1],
  };
  const fechas = [-60, -30, -14];
  const out = [];
  for (const i of insumos) {
    const m = mult[i.id] || [0.96, 0.98, 1];
    fechas.forEach((f, k) =>
      out.push({ insumoId: i.id, proveedorId: i.proveedorId, fecha: isoDia(f), precio: Math.round(i.precioCompra * m[k] * 100) / 100 })
    );
  }
  return out;
}

// 06_Pedidos_Ventas (historial)
function buildVentasHistoricas() {
  const rng = mulberry32(2026);
  const base = { 'PLT-01': 20, 'PLT-02': 12, 'PLT-03': 6, 'BEB-01': 14, 'BEB-02': 10 };
  const dow = [1.3, 0.8, 0.8, 0.9, 1.0, 1.2, 1.35];
  const out = [];
  for (let d = -21; d <= -1; d++) {
    const fecha = isoDia(d);
    const f = dow[new Date(fecha + 'T12:00:00').getDay()];
    for (const [productoId, b] of Object.entries(base)) {
      const cantidad = Math.max(0, Math.round(b * f * (0.85 + rng() * 0.3)));
      out.push({ fecha, productoId, cantidad });
    }
  }
  return out;
}

// 07_Mermas (historial)
function buildMermas() {
  const rng = mulberry32(77);
  const motivos = ['vencido', 'desperdicio de cocina', 'caída', 'mal estado'];
  const tipicas = { 'INS-01': 120, 'INS-10': 250, 'INS-05': 150, 'INS-04': 2, 'INS-06': 100 };
  const out = [];
  for (let d = -14; d <= -1; d++) {
    for (const [insumoId, max] of Object.entries(tipicas)) {
      if (rng() < 0.45) {
        out.push({ fecha: isoDia(d), insumoId, cantidad: Math.max(1, Math.round(max * (0.3 + rng() * 0.7))), motivo: motivos[Math.floor(rng() * motivos.length)] });
      }
    }
  }
  return out;
}

function buildSeed() {
  const ins = insumos.map((i) => ({
    id: i.id, nombre: i.nombre, unidad: i.unidad, unidadCompra: i.unidadCompra, factor: i.factor,
    precioCompra: i.precioCompra, precioAnterior: i.precioCompra, proveedorId: i.proveedorId,
  }));
  const inventario = {};
  for (const i of insumos) inventario[i.id] = { stock: i.stock, minimo: i.minimo };

  return {
    menu: structuredClone(menu),
    insumos: ins,
    proveedores: structuredClone(proveedores),
    recetas: structuredClone(recetas),
    inventario,
    preciosHistoricos: buildPreciosHistoricos(),
    ventasHistoricas: buildVentasHistoricas(),
    mermas: buildMermas(),
    pedidos: [],
    comandas: [],
    recomendaciones: [],
    contadorPedido: 101,
  };
}

async function syncSeedToNeon() {
  const data = buildSeed();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query('TRUNCATE TABLE pedido_items, pedidos, mermas, precios_historicos, recetas, menu, inventario, proveedores RESTART IDENTITY CASCADE');

    for (const p of data.proveedores) {
      await client.query('INSERT INTO proveedores (id, nombre) VALUES ($1, $2)', [p.id, p.nombre]);
    }

    for (const i of data.insumos) {
      const inv = data.inventario[i.id];
      const costoUnitarioBase = i.precioCompra / i.factor;
      await client.query(
        'INSERT INTO inventario (id, nombre, unidad, stock_actual, stock_minimo, costo_unitario, proveedor_id) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [i.id, i.nombre, i.unidad, inv.stock, inv.minimo, costoUnitarioBase, i.proveedorId]
      );
    }

    for (const m of data.menu) {
      const categoria = m.area === 'Cocina' ? 'Plato' : 'Bebida';
      await client.query(
        'INSERT INTO menu (id, nombre, categoria, area_destino, precio_venta) VALUES ($1, $2, $3, $4, $5)',
        [m.id, m.nombre, categoria, m.area, m.precio]
      );
    }

    for (const [prodId, items] of Object.entries(data.recetas)) {
      for (const r of items) {
        await client.query(
          'INSERT INTO recetas (producto_id, insumo_id, cantidad, solo_para_llevar) VALUES ($1, $2, $3, $4)',
          [prodId, r.insumoId, r.cantidad, false]
        );
      }
      if (prodId.startsWith('PLT')) {
        await client.query(
          'INSERT INTO recetas (producto_id, insumo_id, cantidad, solo_para_llevar) VALUES ($1, $2, $3, $4)',
          [prodId, 'INS-13', 1, true]
        );
      }
    }

    for (const ph of data.preciosHistoricos) {
      await client.query(
        'INSERT INTO precios_historicos (insumo_id, proveedor_id, precio_nuevo, fecha) VALUES ($1, $2, $3, $4)',
        [ph.insumoId, ph.proveedorId, ph.precio, ph.fecha]
      );
    }

    for (const merma of data.mermas) {
      await client.query(
        'INSERT INTO mermas (insumo_id, cantidad, motivo, fecha) VALUES ($1, $2, $3, $4)',
        [merma.insumoId, merma.cantidad, merma.motivo, merma.fecha]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Datos semilla sincronizados en Neon PostgreSQL');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Error sincronizando con Neon:', err.message);
  } finally {
    client.release();
  }
}

module.exports = { buildSeed, syncSeedToNeon };