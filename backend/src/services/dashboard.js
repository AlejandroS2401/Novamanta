const { tablaCostos, round } = require('./costos');
const { alertasStock } = require('./inventario');

function dashboard(state) {
  const ventas = state.pedidos.reduce((s, p) => s + p.total, 0);
  const costo = state.pedidos.reduce((s, p) => s + p.costoTotal, 0);
  const top = {};
  for (const p of state.pedidos) for (const l of p.items) top[l.nombre] = (top[l.nombre] || 0) + l.cantidad;
  return {
    ventasTotales: round(ventas),
    costoVentas: round(costo),
    utilidadBruta: round(ventas - costo),
    margenRealPct: ventas ? round(((ventas - costo) / ventas) * 100, 1) : null,
    pedidos: state.pedidos.length,
    ticketPromedio: state.pedidos.length ? round(ventas / state.pedidos.length) : 0,
    comandasPendientes: state.comandas.filter((c) => c.estado !== 'Listo').length,
    productosMasVendidos: Object.entries(top).map(([nombre, cantidad]) => ({ nombre, cantidad })).sort((a, b) => b.cantidad - a.cantidad),
    alertasStock: alertasStock(state),
    margenes: tablaCostos(state),
    recomendacionesPendientes: state.recomendaciones.filter((r) => r.estado === 'pendiente').length,
  };
}

module.exports = { dashboard };
