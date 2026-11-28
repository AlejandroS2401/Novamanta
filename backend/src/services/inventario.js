// Reglas DETERMINISTAS de inventario (sin IA)
const { HttpError } = require('../errors');
const { round } = require('./costos');

function alertasStock(state) {
  return state.insumos
    .map((i) => ({ i, inv: state.inventario[i.id] }))
    .filter(({ inv }) => inv.stock <= inv.minimo)
    .map(({ i, inv }) => ({
      insumoId: i.id,
      nombre: i.nombre,
      unidad: i.unidad,
      stock: round(inv.stock, 1),
      minimo: inv.minimo,
      nivel: inv.stock <= 0 ? 'agotado' : 'bajo',
      mensaje: `Stock mínimo alcanzado: ${i.nombre} queda en ${round(inv.stock, 1)} ${i.unidad} (mínimo ${inv.minimo} ${i.unidad})`,
    }));
}

function listarInventario(state) {
  return state.insumos.map((i) => {
    const inv = state.inventario[i.id];
    return {
      insumoId: i.id, nombre: i.nombre, unidad: i.unidad,
      stock: round(inv.stock, 1), minimo: inv.minimo,
      enAlerta: inv.stock <= inv.minimo,
      precioCompra: i.precioCompra, unidadCompra: i.unidadCompra, proveedorId: i.proveedorId,
    };
  });
}

function registrarMerma(state, { insumoId, cantidad, motivo }) {
  const ins = state.insumos.find((i) => i.id === insumoId);
  if (!ins) throw new HttpError(404, `Insumo ${insumoId} no existe`);
  if (typeof cantidad !== 'number' || !(cantidad > 0)) throw new HttpError(400, 'cantidad debe ser > 0');
  const inv = state.inventario[insumoId];
  inv.stock = Math.max(0, inv.stock - cantidad);
  const merma = { fecha: new Date().toISOString().slice(0, 10), insumoId, cantidad, motivo: motivo || 'sin motivo' };
  state.mermas.push(merma);
  return { merma, stockActual: inv.stock };
}

function reponerStock(state, { insumoId, cantidad }) {
  const ins = state.insumos.find((i) => i.id === insumoId);
  if (!ins) throw new HttpError(404, `Insumo ${insumoId} no existe`);
  if (typeof cantidad !== 'number' || !(cantidad > 0)) throw new HttpError(400, 'cantidad debe ser > 0');
  state.inventario[insumoId].stock += cantidad;
  return { insumoId, stockActual: state.inventario[insumoId].stock };
}

module.exports = { alertasStock, listarInventario, registrarMerma, reponerStock };
