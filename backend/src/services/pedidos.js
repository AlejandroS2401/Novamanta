// Toma de pedidos, enrutamiento a áreas y descuento automático de inventario (DETERMINISTA)
const { HttpError } = require('../errors');
const bus = require('../bus');
const { costoProducto, round } = require('./costos');
const { alertasStock } = require('./inventario');

const ENVASE_ID = 'INS-13';
const ESTADOS = ['Pendiente', 'En preparación', 'Listo'];

function normalizarItems(state, items) {
  if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'El pedido debe tener al menos un item');
  const mapa = new Map();
  for (const it of items) {
    const prod = state.menu.find((p) => p.id === it.productoId);
    if (!prod) throw new HttpError(400, `Producto ${it.productoId} no existe en el menú`);
    if (!Number.isInteger(it.cantidad) || it.cantidad <= 0) throw new HttpError(400, `Cantidad inválida para ${it.productoId}`);
    mapa.set(prod.id, (mapa.get(prod.id) || 0) + it.cantidad);
  }
  return [...mapa].map(([productoId, cantidad]) => ({ productoId, cantidad }));
}

function consumoDePedido(state, tipo, items) {
  const consumo = {};
  const add = (id, q) => { consumo[id] = (consumo[id] || 0) + q; };
  for (const it of items) {
    const prod = state.menu.find((p) => p.id === it.productoId);
    for (const r of state.recetas[prod.id]) add(r.insumoId, r.cantidad * it.cantidad);
    // Regla: para llevar => 1 envase desechable por plato (Cocina)
    if (tipo === 'llevar' && prod.area === 'Cocina') add(ENVASE_ID, it.cantidad);
  }
  return consumo;
}

function crearPedido(state, body, { permitirNegativo = false } = {}) {
  const { tipo, mesa } = body || {};
  if (!['mesa', 'llevar'].includes(tipo)) throw new HttpError(400, "tipo debe ser 'mesa' o 'llevar'");
  if (tipo === 'mesa' && (mesa === undefined || mesa === null || mesa === '')) throw new HttpError(400, 'Falta el número de mesa');

  const items = normalizarItems(state, body.items);
  const consumo = consumoDePedido(state, tipo, items);

  // 1) Verificar stock ANTES de tocar nada (operación atómica)
  const faltantes = Object.entries(consumo)
    .filter(([id, q]) => state.inventario[id].stock < q)
    .map(([id, q]) => ({ insumoId: id, nombre: state.insumos.find((i) => i.id === id).nombre, requerido: q, disponible: state.inventario[id].stock }));
  if (faltantes.length && !permitirNegativo) throw new HttpError(409, 'Stock insuficiente para este pedido', { faltantes });

  // 2) Descontar inventario
  const enAlertaAntes = new Set(alertasStock(state).map((a) => a.insumoId));
  for (const [id, q] of Object.entries(consumo)) state.inventario[id].stock = round(state.inventario[id].stock - q, 3);
  const alertasNuevas = alertasStock(state).filter((a) => !enAlertaAntes.has(a.insumoId));

  // 3) Armar pedido con snapshot de precio y costo
  const numero = state.contadorPedido++;
  const lineas = items.map((it) => {
    const prod = state.menu.find((p) => p.id === it.productoId);
    const costoUnit = costoProducto(state, prod.id).total;
    return {
      productoId: prod.id, nombre: prod.nombre, area: prod.area, cantidad: it.cantidad,
      precioUnitario: prod.precio, subtotal: prod.precio * it.cantidad,
      costoUnitario: round(costoUnit, 3), costoTotal: round(costoUnit * it.cantidad, 2),
    };
  });
  const total = lineas.reduce((s, l) => s + l.subtotal, 0);
  const costoTotal = round(lineas.reduce((s, l) => s + l.costoTotal, 0), 2);

  const pedido = {
    id: numero, tipo, mesa: tipo === 'mesa' ? mesa : null, items: lineas,
    total, costoTotal, utilidad: round(total - costoTotal, 2),
    consumo, creadoEn: new Date().toISOString(),
  };
  state.pedidos.push(pedido);

  // 4) Enrutar por área: platos -> Cocina, bebidas -> Barra
  const comandas = [];
  for (const area of ['Cocina', 'Barra']) {
    const delArea = lineas.filter((l) => l.area === area);
    if (!delArea.length) continue;
    comandas.push({
      id: `C-${numero}-${area}`, pedidoId: numero, area, tipo, mesa: pedido.mesa,
      items: delArea.map((l) => ({ productoId: l.productoId, nombre: l.nombre, cantidad: l.cantidad })),
      estado: 'Pendiente', creadoEn: pedido.creadoEn, actualizadoEn: pedido.creadoEn,
    });
  }
  state.comandas.push(...comandas);

  bus.emit('evento', { tipo: 'pedido_creado', pedidoId: numero, comandas: comandas.map((c) => c.id) });
  for (const a of alertasNuevas) bus.emit('evento', { tipo: 'alerta_stock', ...a });

  return { pedido, comandas, alertasStock: alertasNuevas };
}

function cambiarEstadoComanda(state, id, estado) {
  const c = state.comandas.find((x) => x.id === id);
  if (!c) throw new HttpError(404, `Comanda ${id} no existe`);
  if (!ESTADOS.includes(estado)) throw new HttpError(400, `estado debe ser uno de: ${ESTADOS.join(', ')}`);
  if (ESTADOS.indexOf(estado) !== ESTADOS.indexOf(c.estado) + 1)
    throw new HttpError(409, `Transición inválida: ${c.estado} -> ${estado}`, { siguientePermitido: ESTADOS[ESTADOS.indexOf(c.estado) + 1] || null });
  c.estado = estado;
  c.actualizadoEn = new Date().toISOString();
  bus.emit('evento', { tipo: 'comanda_actualizada', comandaId: id, estado });
  return c;
}

module.exports = { crearPedido, cambiarEstadoComanda, ESTADOS, ENVASE_ID };
