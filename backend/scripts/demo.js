// Ejecuta el caso práctico del pitch contra la API:  npm run demo
const BASE = process.env.API || 'http://localhost:4000/api';
const call = async (method, path, body) => {
  const res = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${JSON.stringify(data)}`);
  return data;
};
const titulo = (t) => console.log(`\n=== ${t} ===`);

(async () => {
  await call('POST', '/admin/reset');

  titulo('1. PROV-01 sube la carne de res: 48 -> 56 Bs/kg');
  const precio = await call('POST', '/precios', { insumoId: 'INS-01', proveedorId: 'PROV-01', precio: 56 });
  console.log(`Variación: ${precio.variacionPct}%`);

  titulo('2. Pedidos en hora pico');
  const pedidos = [
    { tipo: 'mesa', mesa: 3, items: [{ productoId: 'PLT-01', cantidad: 6 }, { productoId: 'BEB-01', cantidad: 4 }] },
    { tipo: 'llevar', items: [{ productoId: 'PLT-01', cantidad: 4 }, { productoId: 'PLT-02', cantidad: 4 }, { productoId: 'BEB-02', cantidad: 2 }] },
    { tipo: 'mesa', mesa: 1, items: [{ productoId: 'PLT-02', cantidad: 2 }, { productoId: 'BEB-01', cantidad: 2 }, { productoId: 'BEB-02', cantidad: 2 }] },
  ];
  for (const p of pedidos) {
    const out = await call('POST', '/pedidos', p);
    console.log(`Pedido #${out.pedido.id} total ${out.pedido.total} Bs -> comandas: ${out.comandas.map((c) => c.area).join(' + ')}`);
  }

  titulo('3. Inventario y alertas');
  const inv = await call('GET', '/inventario');
  for (const id of ['INS-01', 'INS-10', 'INS-13']) { const i = inv.find((x) => x.insumoId === id); console.log(`${i.nombre}: ${i.stock} ${i.unidad}${i.enAlerta ? '  ⚠ ALERTA' : ''}`); }

  titulo('4. Costos y márgenes');
  console.table((await call('GET', '/costos')).filter((c) => c.afectado).map((c) => ({ plato: c.nombre, costoAntes: c.costoAnterior, costoAhora: c.costoActual, margenAntes: c.margenAnteriorPct + '%', margenAhora: c.margenPct + '%', caida: c.variacionMargenPuntos + ' pts' })));

  titulo('5. IA vs regla tradicional');
  const ia = await call('POST', '/ia/recomendaciones');
  console.log(`Fuente: ${ia.fuente}\n${ia.resumen}`);
  console.log(JSON.stringify(ia.comparacion, null, 2));
  for (const r of ia.recomendaciones.slice(0, 4)) console.log(`- [${r.id}] ${r.justificacion}`);
})().catch((e) => { console.error(e.message); process.exit(1); });
