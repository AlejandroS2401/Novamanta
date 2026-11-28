"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { apiRequest, apiUrl } from "../../lib/api";

type Rol = "mesero" | "cocina" | "admin";
type Area = "Cocina" | "Barra";
type EstadoComanda = "Pendiente" | "En preparación" | "Listo";

interface SesionActiva {
  usuario: string;
  nombre: string;
  rol: Rol;
  cargo: string;
}

interface Producto {
  id: string;
  nombre: string;
  area: Area;
  precio: number;
}

interface Insumo {
  insumoId: string;
  nombre: string;
  unidad: string;
  stock: number;
  minimo: number;
  enAlerta: boolean;
}

interface LineaPedido {
  productoId: string;
  nombre: string;
  area: Area;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  costoUnitario: number;
  costoTotal: number;
}

interface Pedido {
  id: number;
  tipo: "mesa" | "llevar";
  mesa: number | string | null;
  items: LineaPedido[];
  total: number;
  costoTotal: number;
  utilidad: number;
  creadoEn: string;
}

interface Comanda {
  id: string;
  pedidoId: number;
  area: Area;
  tipo: "mesa" | "llevar";
  mesa: number | string | null;
  items: { productoId: string; nombre: string; cantidad: number }[];
  estado: EstadoComanda;
}

interface CostoProducto {
  productoId: string;
  nombre: string;
  area: Area;
  precioVenta: number;
  costoActual: number;
  costoAnterior: number;
  margenBs: number;
  margenPct: number;
}

interface ResumenDashboard {
  ventasTotales: number;
  utilidadBruta: number;
  pedidos: number;
  comandasPendientes: number;
}

const PEDIDOS_DEMO = [
  {
    tipo: "mesa",
    mesa: 3,
    items: [
      { productoId: "PLT-01", cantidad: 6 },
      { productoId: "BEB-01", cantidad: 4 },
    ],
  },
  {
    tipo: "llevar",
    items: [
      { productoId: "PLT-01", cantidad: 4 },
      { productoId: "PLT-02", cantidad: 4 },
      { productoId: "BEB-02", cantidad: 2 },
    ],
  },
  {
    tipo: "mesa",
    mesa: 1,
    items: [
      { productoId: "PLT-02", cantidad: 2 },
      { productoId: "BEB-01", cantidad: 2 },
      { productoId: "BEB-02", cantidad: 2 },
    ],
  },
];

function subscribeToSession(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getSessionSnapshot() {
  return window.sessionStorage.getItem("novamanta_sesion");
}

function getServerSessionSnapshot() {
  return null;
}

function parseSession(rawSession: string | null): SesionActiva | null {
  if (!rawSession) return null;
  try {
    const value = JSON.parse(rawSession) as Partial<SesionActiva>;
    if (
      typeof value.usuario !== "string" ||
      typeof value.nombre !== "string" ||
      typeof value.cargo !== "string" ||
      !["mesero", "cocina", "admin"].includes(value.rol ?? "")
    ) {
      return null;
    }
    return value as SesionActiva;
  } catch {
    return null;
  }
}

export default function OperacionesPage() {
  const router = useRouter();
  const rawSesion = useSyncExternalStore(
    subscribeToSession,
    getSessionSnapshot,
    getServerSessionSnapshot
  );
  const sesion = useMemo(() => parseSession(rawSesion), [rawSesion]);
  const [menu, setMenu] = useState<Producto[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [costos, setCostos] = useState<CostoProducto[]>([]);
  const [dashboard, setDashboard] = useState<ResumenDashboard | null>(null);
  const [carrito, setCarrito] = useState<Record<string, number>>({});
  const [destinoPedido, setDestinoPedido] = useState("3");
  const [esParaLlevar, setEsParaLlevar] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [demoEjecutada, setDemoEjecutada] = useState(false);
  const [error, setError] = useState("");

  const cargarDatos = useCallback(async () => {
    try {
      const [menuData, inventarioData, pedidosData, comandasData, costosData, dashboardData] =
        await Promise.all([
          apiRequest<Producto[]>("/menu"),
          apiRequest<Insumo[]>("/inventario"),
          apiRequest<Pedido[]>("/pedidos"),
          apiRequest<Comanda[]>("/comandas"),
          apiRequest<CostoProducto[]>("/costos"),
          apiRequest<ResumenDashboard>("/dashboard"),
        ]);
      setMenu(menuData);
      setInsumos(inventarioData);
      setPedidos([...pedidosData].reverse());
      setComandas([...comandasData].reverse());
      setCostos(costosData);
      setDashboard(dashboardData);
      setError("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo cargar la información del servidor."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!sesion) {
      if (rawSesion) sessionStorage.removeItem("novamanta_sesion");
      router.replace("/login");
    }
  }, [rawSesion, router, sesion]);

  useEffect(() => {
    if (!sesion) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return cargarDatos();
      return undefined;
    });

    const eventos = new EventSource(apiUrl("/eventos"));
    eventos.onmessage = () => {
      void cargarDatos();
    };

    return () => {
      active = false;
      eventos.close();
    };
  }, [sesion, cargarDatos]);

  const cerrarSesion = () => {
    sessionStorage.removeItem("novamanta_sesion");
    router.push("/login");
  };

  const registrarPedido = async () => {
    const items = Object.entries(carrito)
      .filter(([, cantidad]) => cantidad > 0)
      .map(([productoId, cantidad]) => ({ productoId, cantidad }));
    if (!items.length) {
      setError("Agrega al menos un producto antes de registrar el pedido.");
      return;
    }
    if (!esParaLlevar && !destinoPedido.trim()) {
      setError("Ingresa el número de mesa.");
      return;
    }

    setGuardando(true);
    setError("");
    try {
      await apiRequest("/pedidos", {
        method: "POST",
        body: JSON.stringify({
          tipo: esParaLlevar ? "llevar" : "mesa",
          mesa: esParaLlevar ? undefined : Number(destinoPedido),
          items,
        }),
      });
      setCarrito({});
      await cargarDatos();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo registrar el pedido."
      );
    } finally {
      setGuardando(false);
    }
  };

  const avanzarEstadoComanda = async (comanda: Comanda) => {
    const siguiente: Record<EstadoComanda, EstadoComanda | null> = {
      Pendiente: "En preparación",
      "En preparación": "Listo",
      Listo: null,
    };
    const estado = siguiente[comanda.estado];
    if (!estado) return;

    setError("");
    try {
      await apiRequest(`/comandas/${encodeURIComponent(comanda.id)}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ estado }),
      });
      await cargarDatos();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo actualizar la comanda."
      );
    }
  };

  const reiniciarSistema = async () => {
    if (!window.confirm("¿Reiniciar los datos del sistema para todos los usuarios?")) return;
    setGuardando(true);
    setError("");
    try {
      await apiRequest("/admin/reset", { method: "POST" });
      setCarrito({});
      setDemoEjecutada(false);
      await cargarDatos();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo reiniciar el sistema."
      );
    } finally {
      setGuardando(false);
    }
  };

  const ejecutarEscenarioJurado = async () => {
    setGuardando(true);
    setError("");
    try {
      await apiRequest("/admin/reset", { method: "POST" });
      await apiRequest("/precios", {
        method: "POST",
        body: JSON.stringify({
          insumoId: "INS-01",
          proveedorId: "PROV-01",
          precio: 56,
        }),
      });
      for (const pedido of PEDIDOS_DEMO) {
        await apiRequest("/pedidos", {
          method: "POST",
          body: JSON.stringify(pedido),
        });
      }
      setDemoEjecutada(true);
      await cargarDatos();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "No se pudo ejecutar el escenario de demostración."
      );
      await cargarDatos();
    } finally {
      setGuardando(false);
    }
  };

  if (!sesion) return null;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1A17] flex flex-col">
      <header className="bg-[#1C1A17] text-[#FAF7F2] border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#C59B5F]">
              Estación: {sesion.cargo}
            </p>
            <h1 className="font-serif text-xl sm:text-2xl tracking-wide">
              Silpanchería El Valle
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={ejecutarEscenarioJurado}
              disabled={guardando || demoEjecutada}
              className="px-3 py-2 text-xs uppercase tracking-wider border border-[#C59B5F] bg-[#C59B5F]/20 text-[#C59B5F] hover:bg-[#C59B5F] hover:text-[#1C1A17] disabled:opacity-50"
            >
              {demoEjecutada ? "✓ Escenario Demo Activo" : "▶ Simular Caso Jurado"}
            </button>
            <button
              onClick={reiniciarSistema}
              disabled={guardando}
              className="px-2.5 py-2 text-xs text-white/60 hover:text-white border border-white/15 disabled:opacity-50"
              title="Reiniciar inventario y pedidos"
            >
              ↺
            </button>
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium">{sesion.nombre}</p>
              <p className="text-[10px] text-[#E5DEC9]/60">{sesion.usuario}</p>
            </div>
            <button
              onClick={cerrarSesion}
              className="px-3.5 py-2 bg-[#B85D3B] hover:bg-[#9E4B2C] text-white text-xs uppercase tracking-wider"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
        {error && (
          <div role="alert" className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {cargando ? (
          <p role="status" className="text-[#4A453E]">Conectando con el servidor...</p>
        ) : (
          <>
            {sesion.rol === "mesero" && (
              <div className="grid lg:grid-cols-[1fr_340px] gap-6">
                <section>
                  <h2 className="font-serif text-3xl mb-5">Tomar pedido</h2>
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {menu.map((producto) => (
                      <article key={producto.id} className="bg-white border border-[#E2D9C8] p-5">
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="text-[10px] uppercase tracking-widest text-[#B85D3B]">{producto.area}</p>
                            <h3 className="font-serif text-xl mt-1">{producto.nombre}</h3>
                          </div>
                          <strong>{producto.precio} Bs</strong>
                        </div>
                        <div className="mt-5 flex items-center justify-between">
                          <button
                            onClick={() => setCarrito((actual) => ({ ...actual, [producto.id]: Math.max(0, (actual[producto.id] ?? 0) - 1) }))}
                            className="w-9 h-9 border border-[#E2D9C8]"
                            aria-label={`Quitar ${producto.nombre}`}
                          >
                            −
                          </button>
                          <span className="font-semibold">{carrito[producto.id] ?? 0}</span>
                          <button
                            onClick={() => setCarrito((actual) => ({ ...actual, [producto.id]: (actual[producto.id] ?? 0) + 1 }))}
                            className="w-9 h-9 border border-[#E2D9C8]"
                            aria-label={`Agregar ${producto.nombre}`}
                          >
                            +
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                <aside className="bg-white border border-[#E2D9C8] p-5 h-fit">
                  <h3 className="font-serif text-2xl mb-4">Resumen</h3>
                  <label htmlFor="mesa" className="block text-xs uppercase tracking-wider mb-2">Número de mesa</label>
                  <input
                    id="mesa"
                    type="number"
                    min="1"
                    value={destinoPedido}
                    disabled={esParaLlevar}
                    onChange={(event) => setDestinoPedido(event.target.value)}
                    className="w-full border border-[#E2D9C8] px-3 py-2 mb-3 disabled:bg-[#F2ECE1]"
                  />
                  <label className="flex items-center gap-2 text-sm mb-4">
                    <input type="checkbox" checked={esParaLlevar} onChange={(event) => setEsParaLlevar(event.target.checked)} />
                    Pedido para llevar
                  </label>
                  <div className="border-t border-[#E2D9C8] pt-4 space-y-2">
                    {Object.entries(carrito).filter(([, cantidad]) => cantidad > 0).map(([id, cantidad]) => {
                      const producto = menu.find((item) => item.id === id);
                      return (
                        <div key={id} className="flex justify-between text-sm">
                          <span>{cantidad} × {producto?.nombre}</span>
                          <span>{((producto?.precio ?? 0) * cantidad).toFixed(2)} Bs</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 pt-4 border-t border-[#E2D9C8] flex justify-between font-semibold">
                    <span>Total</span>
                    <span>
                      {Object.entries(carrito)
                        .reduce((sum, [id, cantidad]) => sum + (menu.find((item) => item.id === id)?.precio ?? 0) * cantidad, 0)
                        .toFixed(2)} Bs
                    </span>
                  </div>
                  <button
                    onClick={registrarPedido}
                    disabled={guardando}
                    className="mt-5 w-full py-3 bg-[#B85D3B] hover:bg-[#9E4B2C] text-white text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    {guardando ? "Procesando..." : "Registrar pedido"}
                  </button>
                </aside>
              </div>
            )}

            {sesion.rol === "cocina" && (
              <section>
                <h2 className="font-serif text-3xl mb-5">Comandas activas</h2>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {comandas.map((comanda) => (
                    <article key={comanda.id} className="bg-white border border-[#E2D9C8] p-5">
                      <div className="flex justify-between text-sm">
                        <strong>Pedido #{comanda.pedidoId}</strong>
                        <span className="text-[#B85D3B]">{comanda.area}</span>
                      </div>
                      <p className="text-xs text-[#4A453E] mt-1">
                        {comanda.tipo === "llevar" ? "Para llevar" : `Mesa ${comanda.mesa}`}
                      </p>
                      <div className="my-4 space-y-1">
                        {comanda.items.map((item) => (
                          <p key={item.productoId} className="text-sm">{item.cantidad} × {item.nombre}</p>
                        ))}
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs uppercase tracking-wider">{comanda.estado}</span>
                        {comanda.estado !== "Listo" && (
                          <button
                            onClick={() => avanzarEstadoComanda(comanda)}
                            className="px-3 py-2 border border-[#C59B5F] text-xs"
                          >
                            Avanzar
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                  {!comandas.length && <p className="text-[#4A453E]">No hay comandas pendientes.</p>}
                </div>
              </section>
            )}

            {sesion.rol === "admin" && (
              <div className="space-y-8">
                <section>
                  <h2 className="font-serif text-3xl mb-5">Panel administrativo</h2>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-[#E2D9C8] p-5">
                      <p className="text-xs uppercase text-[#4A453E]">Ventas</p>
                      <strong className="text-2xl">{(dashboard?.ventasTotales ?? 0).toFixed(2)} Bs</strong>
                    </div>
                    <div className="bg-white border border-[#E2D9C8] p-5">
                      <p className="text-xs uppercase text-[#4A453E]">Utilidad bruta</p>
                      <strong className="text-2xl">{(dashboard?.utilidadBruta ?? 0).toFixed(2)} Bs</strong>
                    </div>
                    <div className="bg-white border border-[#E2D9C8] p-5">
                      <p className="text-xs uppercase text-[#4A453E]">Pedidos</p>
                      <strong className="text-2xl">{dashboard?.pedidos ?? 0}</strong>
                    </div>
                  </div>
                </section>

                <section className="bg-white border border-[#E2D9C8] p-5 overflow-x-auto">
                  <h3 className="font-serif text-2xl mb-4">Inventario</h3>
                  <table className="w-full text-sm">
                    <thead className="text-left border-b border-[#E2D9C8]">
                      <tr><th className="py-2">Insumo</th><th>Stock</th><th>Mínimo</th><th>Estado</th></tr>
                    </thead>
                    <tbody>
                      {insumos.map((insumo) => (
                        <tr key={insumo.insumoId} className="border-b border-[#E2D9C8]/60">
                          <td className="py-3">{insumo.nombre}</td>
                          <td>{insumo.stock} {insumo.unidad}</td>
                          <td>{insumo.minimo} {insumo.unidad}</td>
                          <td className={insumo.enAlerta ? "text-red-700" : "text-emerald-700"}>
                            {insumo.enAlerta ? "Reponer" : "Disponible"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className="bg-white border border-[#E2D9C8] p-5 overflow-x-auto">
                  <h3 className="font-serif text-2xl mb-4">Costos y márgenes</h3>
                  <table className="w-full text-sm">
                    <thead className="text-left border-b border-[#E2D9C8]">
                      <tr><th className="py-2">Producto</th><th>Precio</th><th>Costo actual</th><th>Costo anterior</th><th>Margen</th></tr>
                    </thead>
                    <tbody>
                      {costos.map((producto) => (
                        <tr key={producto.productoId} className="border-b border-[#E2D9C8]/60">
                          <td className="py-3">{producto.nombre}</td>
                          <td>{producto.precioVenta.toFixed(2)} Bs</td>
                          <td>{producto.costoActual.toFixed(2)} Bs</td>
                          <td>{producto.costoAnterior.toFixed(2)} Bs</td>
                          <td className={producto.margenBs < 0 ? "text-red-700" : "text-emerald-700"}>
                            {producto.margenBs.toFixed(2)} Bs
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            )}

            <section className="mt-8 bg-white border border-[#E2D9C8] p-5">
              <div className="flex flex-wrap justify-between gap-2 items-center">
                <h2 className="font-serif text-2xl">Pedidos recientes</h2>
                {sesion.rol === "admin" && (
                  <p className="text-xs text-[#4A453E]">
                    {dashboard?.comandasPendientes ?? 0} comandas pendientes
                  </p>
                )}
              </div>
              <div className="mt-4 space-y-3">
                {pedidos.slice(0, 8).map((pedido) => (
                  <article key={pedido.id} className="flex flex-wrap justify-between gap-2 border-t border-[#E2D9C8] pt-3 text-sm">
                    <div>
                      <strong>Pedido #{pedido.id}</strong>
                      <span className="ml-3 text-[#4A453E]">
                        {pedido.tipo === "llevar" ? "Para llevar" : `Mesa ${pedido.mesa}`}
                      </span>
                    </div>
                    <strong>{pedido.total.toFixed(2)} Bs</strong>
                  </article>
                ))}
                {!pedidos.length && <p className="text-sm text-[#4A453E]">Aún no hay pedidos.</p>}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
