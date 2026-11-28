const { Router } = require('express');
const store = require('../store');
const bus = require('../bus');
const { tablaCostos, actualizarPrecioInsumo, costoProducto } = require('../services/costos');
const { alertasStock, listarInventario, registrarMerma, reponerStock } = require('../services/inventario');
const { crearPedido, cambiarEstadoComanda } = require('../services/pedidos');
const { dashboard } = require('../services/dashboard');
const { generarRecomendaciones, decidirRecomendacion, pronosticarDemanda } = require('../services/ia');

const r = Router();
const S = () => store.get();
const guardar = (fn) => (req, res) => { const out = fn(req, res); store.save(); return res.json(out); };

r.get('/health', (_req, res) => res.json({ ok: true, hora: new Date().toISOString() }));

// ---- Catálogo ----
r.get('/menu', (_req, res) => res.json(S().menu));
r.get('/recetas', (_req, res) => res.json(S().recetas));
r.get('/proveedores', (_req, res) => res.json(S().proveedores));
r.get('/precios/historico', (req, res) => {
  const { insumoId } = req.query;
  res.json(S().preciosHistoricos.filter((h) => !insumoId || h.insumoId === insumoId));
});

// ---- Mesero / Caja ----
r.post('/pedidos', (req, res) => {
  const out = crearPedido(S(), req.body, { permitirNegativo: process.env.PERMITIR_STOCK_NEGATIVO === 'true' });
  store.save();
  res.status(201).json(out);
});
r.get('/pedidos', (_req, res) => res.json(S().pedidos));
r.get('/pedidos/:id', (req, res) => {
  const p = S().pedidos.find((x) => x.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Pedido no existe' });
  res.json({ ...p, comandas: S().comandas.filter((c) => c.pedidoId === p.id) });
});

// ---- Cocina / Barra ----
r.get('/comandas', (req, res) => {
  const { area, estado } = req.query;
  res.json(S().comandas.filter((c) => (!area || c.area.toLowerCase() === String(area).toLowerCase()) && (!estado || c.estado === estado)));
});
r.patch('/comandas/:id/estado', guardar((req) => cambiarEstadoComanda(S(), req.params.id, req.body?.estado)));

// ---- Inventario y mermas ----
r.get('/inventario', (_req, res) => res.json(listarInventario(S())));
r.get('/inventario/alertas', (_req, res) => res.json(alertasStock(S())));
r.post('/inventario/reposicion', guardar((req) => reponerStock(S(), req.body)));
r.get('/mermas', (_req, res) => res.json(S().mermas));
r.post('/mermas', guardar((req) => registrarMerma(S(), req.body)));

// ---- Precios y costos ----
r.post('/precios', guardar((req) => actualizarPrecioInsumo(S(), req.body)));
r.get('/costos', (_req, res) => res.json(tablaCostos(S())));
r.get('/costos/:productoId', (req, res) => res.json(costoProducto(S(), req.params.productoId)));

// ---- Administrador ----
r.get('/dashboard', (_req, res) => res.json(dashboard(S())));

// ---- IA ----
r.get('/ia/demanda', (_req, res) => res.json(pronosticarDemanda(S())));
r.post('/ia/recomendaciones', async (_req, res) => { const out = await generarRecomendaciones(S()); store.save(); res.json(out); });
r.get('/ia/recomendaciones', (_req, res) => res.json(S().recomendaciones));
r.post('/ia/recomendaciones/:id/decision', guardar((req) => decidirRecomendacion(S(), req.params.id, req.body || {})));

// ---- Tiempo real (SSE) para pantallas de Cocina/Barra/Admin ----
r.get('/eventos', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  const send = (e) => res.write(`data: ${JSON.stringify(e)}\n\n`);
  bus.on('evento', send);
  const ping = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { bus.off('evento', send); clearInterval(ping); });
});

// ---- Demo ----
r.post('/admin/reset', (_req, res) => { store.reset(); res.json({ ok: true, mensaje: 'Datos restablecidos al estado inicial' }); });

module.exports = r;
