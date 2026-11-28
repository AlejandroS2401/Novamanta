const fs = require('fs');
const path = require('path');
const { buildSeed, syncSeedToNeon } = require('./data/seed');
const { pool } = require('./db');

const FILE = path.join(__dirname, '..', 'data-runtime.json');
const persist = () => process.env.PERSIST === 'true';

let state;

function init() {
  if (persist() && fs.existsSync(FILE)) {
    try {
      state = JSON.parse(fs.readFileSync(FILE, 'utf8'));
      return state;
    } catch { /* usa seed */ }
  }
  state = buildSeed();
  return state;
}

// Sincroniza el estado actual en memoria hacia NeonTech PostgreSQL en segundo plano
async function syncStateToNeon(snapshot) {
  if (!process.env.DATABASE_URL || !snapshot) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Actualizar stock y costos actuales en inventario
    for (const ins of snapshot.insumos || []) {
      const inv = snapshot.inventario?.[ins.id];
      const costoBase = ins.precioCompra / (ins.factor || 1);
      if (inv) {
        await client.query(
          'UPDATE inventario SET stock_actual = $1, costo_unitario = $2 WHERE id = $3',
          [inv.stock, costoBase, ins.id]
        );
      }
    }

    // 2. Sincronizar variaciones de precios
    await client.query('TRUNCATE TABLE precios_historicos RESTART IDENTITY');
    for (const ph of snapshot.preciosHistoricos || []) {
      await client.query(
        'INSERT INTO precios_historicos (insumo_id, proveedor_id, precio_nuevo, fecha) VALUES ($1, $2, $3, $4)',
        [ph.insumoId, ph.proveedorId || null, ph.precio, ph.fecha || new Date().toISOString()]
      );
    }

// 3. Sincronizar pedidos e ítems en vivo
    await client.query('TRUNCATE TABLE pedido_items, pedidos RESTART IDENTITY CASCADE');
    for (const ped of snapshot.pedidos || []) {
      const codigo = `#${ped.id}`;
      const modalidad = ped.tipo === 'llevar' ? 'Para llevar' : 'Mesa';
      const mesa = ped.tipo === 'llevar' ? 'Para llevar' : `Mesa ${ped.mesa}`;
      const resPed = await client.query(
        'INSERT INTO pedidos (codigo_pedido, mesa, modalidad, estado, total) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [codigo, mesa, modalidad, 'Pendiente', ped.total || 0]
      );
      const dbPedidoId = resPed.rows[0].id;

      for (const item of ped.items || []) {
        await client.query(
          'INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario, costo_unitario_momento, estado_area) VALUES ($1, $2, $3, $4, $5, $6)',
          [
            dbPedidoId,
            item.productoId,
            item.cantidad,
            item.precioUnitario || 0,
            item.costoUnitario || 0,
            'Pendiente',
          ]
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.warn('⚠️ Modo respaldo local activo (sin conexión a Neon):', err.message);
  } finally {
    client.release();
  }
}

function save() {
  if (persist()) fs.writeFileSync(FILE, JSON.stringify(state));
  syncStateToNeon(structuredClone(state)).catch(() => {});
}

function reset() {
  state = buildSeed();
  if (persist()) fs.writeFileSync(FILE, JSON.stringify(state));
  syncSeedToNeon().catch(() => {});
  return state;
}

const get = () => state;

module.exports = { init, get, save, reset };