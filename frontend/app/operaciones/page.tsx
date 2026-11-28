// ... (mantén las interfaces y constantes INSUMOS_INICIALES y MENU_OFICIAL iguales arriba)
import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface SesionActiva {
  usuario: string;
  nombre: string;
  rol: Rol;
  cargo: string;
}

export default function OperacionesPage() {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionActiva | null>(null);

  const [insumos, setInsumos] = useState<Insumo[]>(INSUMOS_INICIALES);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [contadorPedido, setContadorPedido] = useState<number>(101);

  // Estado del carrito del Mesero
  const [carrito, setCarrito] = useState<{ [prodId: string]: number }>({});
  const [destinoPedido, setDestinoPedido] = useState<string>("Mesa 3");
  const [esParaLlevar, setEsParaLlevar] = useState<boolean>(false);

  // Estado para demo de variación de proveedor
  const [precioCarneKg, setPrecioCarneKg] = useState<number>(48);
  const [demoEjecutada, setDemoEjecutada] = useState<boolean>(false);

  // 1. Verificar sesión y cargar estado compartido entre roles
  useEffect(() => {
    const rawSesion = sessionStorage.getItem("novamanta_sesion");
    if (!rawSesion) {
      router.replace("/login");
      return;
    }
    setSesion(JSON.parse(rawSesion));

    const savedInsumos = localStorage.getItem("elvalle_insumos");
    const savedPedidos = localStorage.getItem("elvalle_pedidos");
    const savedContador = localStorage.getItem("elvalle_contador");
    const savedPrecio = localStorage.getItem("elvalle_precio_carne");

    if (savedInsumos) setInsumos(JSON.parse(savedInsumos));
    if (savedPedidos) setPedidos(JSON.parse(savedPedidos));
    if (savedContador) setContadorPedido(Number(savedContador));
    if (savedPrecio) setPrecioCarneKg(Number(savedPrecio));
  }, [router]);

  // 2. Guardar cambios automáticamente para que al cambiar de usuario todo esté sincronizado
  useEffect(() => {
    if (!sesion) return;
    localStorage.setItem("elvalle_insumos", JSON.stringify(insumos));
    localStorage.setItem("elvalle_pedidos", JSON.stringify(pedidos));
    localStorage.setItem("elvalle_contador", String(contadorPedido));
    localStorage.setItem("elvalle_precio_carne", String(precioCarneKg));
  }, [insumos, pedidos, contadorPedido, precioCarneKg, sesion]);

  const cerrarSesion = () => {
    sessionStorage.removeItem("novamanta_sesion");
    router.push("/login");
  };

  // (Mantén aquí tus funciones calcularCostoPlato, registrarPedido, avanzarEstadoComanda y useMemo iguales)
  // En ejecutarEscenarioJurado y reiniciarSistema, elimina la línea setRolActivo("admin") para respetar el rol logueado.

  if (!sesion) return null;

  const rolActivo = sesion.rol; // Cada usuario ve EXCLUSIVAMENTE su ventana

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1A17] flex flex-col">
      {/* ================= BARRA SUPERIOR CON USUARIO AUTENTICADO ================= */}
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

          {/* Controles rápidos para la demostración del Hackathon */}
          <div className="flex items-center gap-3">
            <button
              onClick={ejecutarEscenarioJurado}
              disabled={demoEjecutada}
              className={`px-3 py-2 text-xs uppercase tracking-wider border transition ${
                demoEjecutada
                  ? "border-emerald-500/50 text-emerald-400 cursor-default"
                  : "border-[#C59B5F] bg-[#C59B5F]/20 text-[#C59B5F] hover:bg-[#C59B5F] hover:text-[#1C1A17]"
              }`}
            >
              {demoEjecutada ? "✓ Escenario Demo Activo" : "▶ Simular Caso Jurado"}
            </button>

            <button
              onClick={() => {
                localStorage.clear();
                reiniciarSistema();
              }}
              className="px-2.5 py-2 text-xs text-white/60 hover:text-white border border-white/15"
              title="Reiniciar inventario y pedidos"
            >
              ↺
            </button>

            <span className="text-white/20 hidden sm:inline">|</span>

            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-[#FAF7F2]">{sesion.nombre}</p>
              <p className="text-[10px] text-[#E5DEC9]/60">{sesion.usuario}</p>
            </div>

            <button
              onClick={cerrarSesion}
              className="px-3.5 py-2 bg-[#B85D3B] hover:bg-[#9E4B2C] text-white text-xs uppercase tracking-wider transition"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      {/* A partir de aquí va exactamente el mismo <main> con {rolActivo === "mesero" && ...}, {rolActivo === "cocina" && ...} y {rolActivo === "admin" && ...} */}