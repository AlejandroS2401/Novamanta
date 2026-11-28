// Reglas DETERMINISTAS de costeo (sin IA)
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

const costoPorUnidadBase = (ins, precio) => (precio ?? ins.precioCompra) / ins.factor;

function costoProducto(state, productoId, usarPrecioAnterior = false) {
  let total = 0;
  const detalle = [];
  for (const r of state.recetas[productoId] || []) {
    const ins = state.insumos.find((i) => i.id === r.insumoId);
    const precio = usarPrecioAnterior ? ins.precioAnterior : ins.precioCompra;
    const costo = r.cantidad * costoPorUnidadBase(ins, precio);
    total += costo;
    detalle.push({ insumoId: ins.id, nombre: ins.nombre, cantidad: r.cantidad, unidad: ins.unidad, costo: round(costo, 3) });
  }
  return { total, detalle };
}

function tablaCostos(state) {
  return state.menu.map((p) => {
    const act = costoProducto(state, p.id).total;
    const ant = costoProducto(state, p.id, true).total;
    const mAct = (p.precio - act) / p.precio;
    const mAnt = (p.precio - ant) / p.precio;
    return {
      productoId: p.id,
      nombre: p.nombre,
      area: p.area,
      precioVenta: p.precio,
      costoActual: round(act),
      costoAnterior: round(ant),
      margenBs: round(p.precio - act),
      margenPct: round(mAct * 100, 1),
      margenAnteriorPct: round(mAnt * 100, 1),
      variacionMargenPuntos: round((mAct - mAnt) * 100, 1),
      afectado: Math.abs(act - ant) > 1e-9,
    };
  });
}

function actualizarPrecioInsumo(state, { insumoId, proveedorId, precio }) {
  const { HttpError } = require('../errors');
  const ins = state.insumos.find((i) => i.id === insumoId);
  if (!ins) throw new HttpError(404, `Insumo ${insumoId} no existe`);
  const prov = state.proveedores.find((p) => p.id === proveedorId);
  if (!prov) throw new HttpError(404, `Proveedor ${proveedorId} no existe`);
  if (typeof precio !== 'number' || !(precio > 0)) throw new HttpError(400, 'precio debe ser un número > 0');

  const prev = ins.precioCompra;
  ins.precioAnterior = prev;
  ins.precioCompra = precio;
  ins.proveedorId = proveedorId;
  state.preciosHistoricos.push({ insumoId, proveedorId, fecha: new Date().toISOString().slice(0, 10), precio });

  return {
    insumoId,
    insumo: ins.nombre,
    unidadCompra: ins.unidadCompra,
    precioAnterior: prev,
    precioNuevo: precio,
    variacionPct: round(((precio - prev) / prev) * 100, 1),
    platosAfectados: tablaCostos(state).filter((c) => c.afectado),
  };
}

module.exports = { round, costoProducto, tablaCostos, actualizarPrecioInsumo };
