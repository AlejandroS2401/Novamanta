/**
 * Módulo de IA — opciones 1 (Compras inteligentes) + 4 (Impacto y precios) + base de 2 (Demanda).
 *
 * Diseño: las reglas de inventario/costos son deterministas (otros servicios).
 * Aquí la IA:
 *   1) pronostica demanda (media móvil ponderada + factor día de semana),
 *   2) calcula cantidad/momento de compra considerando stock, mínimo, mermas y tendencia de precio,
 *   3) propone ajuste de precio MÍNIMO que recupera el margen objetivo,
 *   4) compara cada recomendación contra una REGLA TRADICIONAL,
 *   5) redacta la justificación con un LLM (opcional). Sin API key => modo local/offline.
 * Todo queda "pendiente" hasta que el administrador lo aprueba o rechaza.
 */
const { HttpError } = require('../errors');
const { tablaCostos, round } = require('./costos');

const hoyISO = () => new Date().toISOString().slice(0, 10);
const diasAtras = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };

// ---------- 1. Pronóstico de demanda ----------
function pronosticarDemanda(state) {
  const porDia = {};
  for (const v of state.ventasHistoricas) {
    porDia[v.fecha] ??= {};
    porDia[v.fecha][v.productoId] = (porDia[v.fecha][v.productoId] || 0) + v.cantidad;
  }
  const fechas = Object.keys(porDia).sort().reverse().slice(0, 14);
  const manana = new Date(); manana.setDate(manana.getDate() + 1);
  const dow = manana.getDay();

  const porProducto = {};
  for (const p of state.menu) {
    let num = 0, den = 0, sumAll = 0, sumDow = 0, nDow = 0;
    fechas.forEach((f, i) => {
      const q = porDia[f][p.id] || 0;
      const w = Math.pow(0.9, i);
      num += q * w; den += w; sumAll += q;
      if (new Date(f + 'T12:00:00').getDay() === dow) { sumDow += q; nDow++; }
    });
    const wma = den ? num / den : 0;
    const prom = fechas.length ? sumAll / fechas.length : 0;
    let factor = nDow && prom ? sumDow / nDow / prom : 1;
    factor = Math.min(1.5, Math.max(0.7, factor));
    porProducto[p.id] = { nombre: p.nombre, unidades: Math.round(wma * factor), promedio14d: round(prom, 1), factorDiaSemana: round(factor, 2) };
  }
  return { fechaObjetivo: manana.toISOString().slice(0, 10), porProducto };
}

// ---------- tendencia de precio (vs ~30 días atrás) ----------
function tendenciaPrecio(state, ins) {
  const hist = state.preciosHistoricos.filter((h) => h.insumoId === ins.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const corte = diasAtras(30);
  const ref = [...hist].reverse().find((h) => h.fecha <= corte) || hist[0];
  if (!ref) return 0;
  return round(((ins.precioCompra - ref.precio) / ref.precio) * 100, 1);
}

// ---------- 2. Compras inteligentes vs regla tradicional ----------
function analizarCompras(state, demanda) {
  const H0 = Number(process.env.IA_HORIZONTE_DIAS || 3);
  const consumoDia = {};
  for (const p of state.menu)
    for (const r of state.recetas[p.id])
      consumoDia[r.insumoId] = (consumoDia[r.insumoId] || 0) + demanda.porProducto[p.id].unidades * r.cantidad;

  const mermaDia = {};
  for (const m of state.mermas) mermaDia[m.insumoId] = (mermaDia[m.insumoId] || 0) + m.cantidad / 14;

  const items = [];
  for (const ins of state.insumos) {
    const inv = state.inventario[ins.id];
    const cd = (consumoDia[ins.id] || 0) + (mermaDia[ins.id] || 0);
    const tendencia = tendenciaPrecio(state, ins);
    let H = H0;
    if (tendencia > 5) H = H0 + 2;           // precio al alza -> anticipar compra
    else if (tendencia < -5) H = Math.max(1, H0 - 1); // precio a la baja -> comprar lo justo

    const paso = ins.unidad === 'unid' ? 1 : 500;
    const objetivo = cd * H + inv.minimo;
    const cantIA = Math.max(0, Math.ceil((objetivo - inv.stock) / paso) * paso);
    const cantTrad = inv.stock <= inv.minimo ? Math.ceil((2 * inv.minimo - inv.stock) / paso) * paso : 0;
    if (!cantIA && !cantTrad) continue;

    const cobertura = (s) => (cd > 0 ? round(s / cd, 1) : null);
    const costo = (c) => round((c / ins.factor) * ins.precioCompra, 2);
    const cobActual = cobertura(inv.stock);
    const cobTrad = cobertura(inv.stock + cantTrad);
    const urgencia = inv.stock <= inv.minimo || (cobActual !== null && cobActual < 1) ? 'alta' : cobActual !== null && cobActual < 2 ? 'media' : 'baja';

    items.push({
      id: `REC-COMPRA-${ins.id}`, tipo: 'compra', estado: 'pendiente',
      insumoId: ins.id, insumo: ins.nombre, unidad: ins.unidad, unidadCompra: ins.unidadCompra,
      stock: round(inv.stock, 1), minimo: inv.minimo,
      consumoDiarioPronosticado: round(cd), coberturaDias: cobActual,
      tendenciaPrecioPct: tendencia, horizonteDias: H, urgencia,
      inteligente: {
        cantidad: cantIA, costoEstimado: costo(cantIA), coberturaDiasResultante: cobertura(inv.stock + cantIA),
        cuando: urgencia === 'alta' ? 'Hoy' : urgencia === 'media' ? 'Antes de mañana' : 'En 2-3 días',
      },
      tradicional: {
        regla: 'Si stock ≤ mínimo, reponer hasta 2× el mínimo',
        dispara: inv.stock <= inv.minimo, cantidad: cantTrad, costoEstimado: costo(cantTrad), coberturaDiasResultante: cobTrad,
      },
      riesgoQuiebreTradicional: cobTrad !== null && cobTrad < 1,
    });
  }
  const orden = { alta: 0, media: 1, baja: 2 };
  return items.sort((a, b) => orden[a.urgencia] - orden[b.urgencia]);
}

// ---------- 3. Impacto de precios vs regla tradicional ----------
function analizarPrecios(state) {
  const objetivo = Number(process.env.IA_MARGEN_OBJETIVO || 70) / 100;
  return tablaCostos(state).filter((c) => c.afectado).map((c) => {
    let alzaMax = 0, insumoMax = null;
    for (const r of state.recetas[c.productoId]) {
      const ins = state.insumos.find((i) => i.id === r.insumoId);
      const pct = ((ins.precioCompra - ins.precioAnterior) / ins.precioAnterior) * 100;
      if (pct > alzaMax) { alzaMax = pct; insumoMax = ins.nombre; }
    }
    const margenActual = c.margenPct / 100;
    const precioIA = margenActual >= objetivo ? c.precioVenta : Math.ceil((c.costoActual / (1 - objetivo)) * 2) / 2;
    const precioTrad = Math.ceil(c.precioVenta * (1 + alzaMax / 100) * 2) / 2;
    const margen = (p) => round(((p - c.costoActual) / p) * 100, 1);
    const alzaCliente = (p) => round(((p - c.precioVenta) / c.precioVenta) * 100, 1);
    return {
      id: `REC-PRECIO-${c.productoId}`, tipo: 'precio', estado: 'pendiente',
      productoId: c.productoId, producto: c.nombre, insumoCausa: insumoMax, alzaInsumoPct: round(alzaMax, 1),
      precioActual: c.precioVenta, costoActual: c.costoActual, margenActualPct: c.margenPct, margenAnteriorPct: c.margenAnteriorPct,
      margenObjetivoPct: objetivo * 100,
      inteligente: { accion: precioIA === c.precioVenta ? 'mantener' : 'ajustar', precioSugerido: precioIA, margenResultantePct: margen(precioIA), alzaAlClientePct: alzaCliente(precioIA) },
      tradicional: { regla: `Subir el precio el mismo % que subió el insumo (${round(alzaMax, 1)}%)`, precioSugerido: precioTrad, margenResultantePct: margen(precioTrad), alzaAlClientePct: alzaCliente(precioTrad) },
    };
  });
}

// ---------- 4. Justificación (LLM opcional con fallback local) ----------
function justificacionLocal(r) {
  if (r.tipo === 'compra') {
    const u = r.unidad;
    return `${r.insumo}: hay ${r.stock} ${u} (≈${r.coberturaDias ?? '∞'} días de cobertura) y se pronostican ${Math.round(r.consumoDiarioPronosticado)} ${u}/día. ` +
      `Comprar ${r.inteligente.cantidad} ${u} (${r.inteligente.costoEstimado} Bs) ${r.inteligente.cuando.toLowerCase()}` +
      (r.tendenciaPrecioPct > 5 ? `; el precio subió ${r.tendenciaPrecioPct}% en 30 días, conviene anticipar.` : '.') +
      (r.riesgoQuiebreTradicional ? ' La regla tradicional dejaría menos de 1 día de cobertura (riesgo de quiebre).' : '');
  }
  return r.inteligente.accion === 'mantener'
    ? `${r.producto}: el margen (${r.margenActualPct}%) sigue sobre el objetivo; no hace falta subir el precio aunque ${r.insumoCausa} subió ${r.alzaInsumoPct}%.`
    : `${r.producto}: el margen cayó de ${r.margenAnteriorPct}% a ${r.margenActualPct}%. Subir a ${r.inteligente.precioSugerido} Bs (+${r.inteligente.alzaAlClientePct}%) recupera ${r.inteligente.margenResultantePct}% de margen; ` +
      `la regla tradicional pediría ${r.tradicional.precioSugerido} Bs (+${r.tradicional.alzaAlClientePct}%) trasladando todo el alza al cliente.`;
}

async function redactarConLLM(recs, demanda) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'claude-sonnet-5-5',
        max_tokens: 1500,
        system:
          'Eres un asesor de gestión para una silpanchería en Cochabamba, Bolivia. Recibes cálculos YA HECHOS (no los recalcules ni inventes cifras). ' +
          'Para cada recomendación escribe una justificación breve (máx. 2 frases, español claro, montos en Bs) que explique por qué la sugerencia inteligente supera a la regla tradicional. ' +
          'Responde SOLO JSON: {"resumen":"...", "justificaciones":{"<id>":"..."}}',
        messages: [{ role: 'user', content: JSON.stringify({ demandaMañana: demanda, recomendaciones: recs }) }],
      }),
    });
    if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);
    const data = await res.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return json;
  } catch (e) {
    console.warn('[IA] LLM no disponible, usando modo local:', e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Orquestación ----------
async function generarRecomendaciones(state) {
  const demanda = pronosticarDemanda(state);
  const compras = analizarCompras(state, demanda).slice(0, 8);
  const precios = analizarPrecios(state);
  const recs = [...compras, ...precios];

  const llm = await redactarConLLM(recs, demanda);
  for (const r of recs) r.justificacion = llm?.justificaciones?.[r.id] || justificacionLocal(r);

  const quiebres = compras.filter((c) => c.riesgoQuiebreTradicional).length;
  const conAjuste = precios.filter((p) => p.inteligente.accion === 'ajustar');
  const prom = (arr, f) => (arr.length ? round(arr.reduce((s, x) => s + f(x), 0) / arr.length, 1) : 0);
  const comparacion = {
    compras: {
      recomendaciones: compras.length,
      quiebresEvitadosVsTradicional: quiebres,
      coberturaPromedioDias: {
        inteligente: prom(compras.filter((c) => c.inteligente.coberturaDiasResultante !== null), (c) => c.inteligente.coberturaDiasResultante),
        tradicional: prom(compras.filter((c) => c.tradicional.coberturaDiasResultante !== null), (c) => c.tradicional.coberturaDiasResultante),
      },
    },
    precios: {
      platosAfectados: precios.length,
      platosQueRequierenAjuste: conAjuste.length,
      alzaPromedioAlClientePct: {
        inteligente: prom(precios, (p) => p.inteligente.alzaAlClientePct),
        tradicional: prom(precios, (p) => p.tradicional.alzaAlClientePct),
      },
    },
  };

  const resultado = {
    generadoEn: new Date().toISOString(),
    fuente: llm ? 'llm' : 'local',
    resumen: llm?.resumen ||
      `Se pronostican ${Object.values(demanda.porProducto).reduce((s, p) => s + p.unidades, 0)} unidades para ${demanda.fechaObjetivo}. ` +
      `${compras.filter((c) => c.urgencia === 'alta').length} insumos requieren compra urgente y ${conAjuste.length} ${conAjuste.length === 1 ? 'plato necesita' : 'platos necesitan'} ajuste de precio.`,
    demandaPronosticada: demanda,
    comparacion,
    recomendaciones: recs,
  };

  // Guardar para revisión del administrador (reemplaza las pendientes anteriores)
  state.recomendaciones = [...state.recomendaciones.filter((r) => r.estado !== 'pendiente'), ...recs];
  return resultado;
}

function decidirRecomendacion(state, id, { decision, nota }) {
  const rec = state.recomendaciones.find((r) => r.id === id);
  if (!rec) throw new HttpError(404, `Recomendación ${id} no existe`);
  if (!['aprobar', 'rechazar'].includes(decision)) throw new HttpError(400, "decision debe ser 'aprobar' o 'rechazar'");
  if (rec.estado !== 'pendiente') throw new HttpError(409, `Ya fue ${rec.estado}`);
  rec.estado = decision === 'aprobar' ? 'aprobada' : 'rechazada';
  rec.nota = nota || null;
  rec.decididoEn = new Date().toISOString();
  if (decision === 'aprobar' && rec.tipo === 'precio' && rec.inteligente.accion === 'ajustar') {
    state.menu.find((p) => p.id === rec.productoId).precio = rec.inteligente.precioSugerido;
  }
  return rec;
}

module.exports = { generarRecomendaciones, decidirRecomendacion, pronosticarDemanda };
