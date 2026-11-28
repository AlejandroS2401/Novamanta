"use client";

import React, { useState } from "react";

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [lang, setLang] = useState<"ES" | "EN">("ES");

  const actionLinks = [
    { label: "Reservas", href: "#reservas", primary: true },
    { label: "Para recoger", href: "#recoger", primary: false },
    { label: "Delivery", href: "#delivery", primary: false },
    { label: "Experiencias", href: "#experiencias", primary: false },
  ];

  const navLinks = [
    { label: "Quiénes Somos", href: "#quienes-somos" },
    { label: "Nuestra Propuesta", href: "#propuesta" },
    { label: "Atendemos", href: "#horarios" },
    { label: "Ubícanos", href: "#ubicacion" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1A17]">
      {/* ================= NAVBAR SUPERIOR ================= */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#1C1A17]/85 backdrop-blur-md border-b border-white/10 text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Logo Editorial */}
          <a
            href="#"
            className="font-serif text-2xl md:text-3xl tracking-[0.22em] uppercase font-semibold text-[#FAF7F2]"
          >
            NOVAMANTA
          </a>

          {/* Navegación Desktop */}
          <nav className="hidden lg:flex items-center gap-8 text-xs tracking-[0.18em] uppercase text-[#E5DEC9]">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="hover:text-[#C59B5F] transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Acciones + Selector de Idioma */}
          <div className="hidden md:flex items-center gap-4">
            <a
              href="#reservas"
              className="px-5 py-2.5 text-xs uppercase tracking-[0.16em] bg-[#B85D3B] hover:bg-[#9E4B2C] text-white transition-colors duration-200"
            >
              Reservas
            </a>
            <button
              onClick={() => setLang(lang === "ES" ? "EN" : "ES")}
              className="text-xs tracking-widest uppercase px-2.5 py-1.5 border border-white/25 hover:border-[#C59B5F] text-[#E5DEC9] transition"
            >
              {lang}
            </button>
            <a
  href="/operaciones"
  target="_blank"
  rel="noopener noreferrer"
  className="text-xs tracking-widest uppercase px-3 py-1.5 border border-[#C59B5F]/60 text-[#C59B5F] hover:bg-[#C59B5F] hover:text-[#1C1A17] transition"
>
  Personal / Admin
</a>
          </div>

          {/* Botón Menú Móvil */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Abrir menú"
            className="lg:hidden p-2 text-[#FAF7F2] focus:outline-none"
          >
            <div className="w-6 flex flex-col gap-1.5">
              <span
                className={`h-[1.5px] bg-current transition-transform ${
                  menuOpen ? "rotate-45 translate-y-2" : ""
                }`}
              />
              <span
                className={`h-[1.5px] bg-current transition-opacity ${
                  menuOpen ? "opacity-0" : ""
                }`}
              />
              <span
                className={`h-[1.5px] bg-current transition-transform ${
                  menuOpen ? "-rotate-45 -translate-y-2" : ""
                }`}
              />
            </div>
          </button>
        </div>

        {/* Drawer Móvil */}
        {menuOpen && (
          <div className="lg:hidden bg-[#1C1A17] border-t border-white/10 px-6 py-8 flex flex-col gap-5 text-center">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="text-sm uppercase tracking-[0.2em] text-[#E5DEC9] hover:text-[#C59B5F]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-4 border-t border-white/10 flex flex-wrap justify-center gap-3">
              {actionLinks.map((action) => (
                <a
                  key={action.label}
                  href={action.href}
                  onClick={() => setMenuOpen(false)}
                  className={`px-4 py-2 text-xs uppercase tracking-[0.15em] ${
                    action.primary
                      ? "bg-[#B85D3B] text-white"
                      : "border border-white/25 text-[#FAF7F2]"
                  }`}
                >
                  {action.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* ================= HERO PRINCIPAL ================= */}
      <section className="relative h-[92vh] min-h-[620px] flex items-center justify-center text-center text-[#FAF7F2] pt-20 overflow-hidden bg-[#1C1A17]">
        {/* Fondo oscuro con textura/imagen */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45 scale-105"
          style={{
            backgroundImage:
              "url('https://ylushaayhmufwdmuqafv.supabase.co/storage/v1/object/public/focus-recipes/r/silpancho-light.jpg')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#1C1A17]/70 via-[#1C1A17]/40 to-[#1C1A17]/90" />

        <div className="relative z-10 max-w-3xl mx-auto px-6 flex flex-col items-center">
          <span className="text-xs uppercase tracking-[0.35em] text-[#C59B5F] mb-4">
            Autenticidad • Identidad • Origen
          </span>
          <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl font-normal tracking-wide leading-[1.1] mb-6">
            NOVAMANTA
          </h1>
          <p className="text-base sm:text-lg text-[#E5DEC9]/90 font-light max-w-xl leading-relaxed mb-10">
            Revalorizando nuestras raíces con una mirada contemporánea, respeto por el
            origen y dedicación en cada detalle.
          </p>

          {/* Botonera de Acciones Rápidas (Estilo Phayawi) */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {actionLinks.map((btn) => (
              <a
                key={btn.label}
                href={btn.href}
                className={`px-6 py-3 text-xs uppercase tracking-[0.18em] transition-all duration-300 ${
                  btn.primary
                    ? "bg-[#B85D3B] hover:bg-[#9E4B2C] text-white shadow-lg"
                    : "bg-[#1C1A17]/60 hover:bg-[#FAF7F2] hover:text-[#1C1A17] text-[#FAF7F2] border border-[#FAF7F2]/40"
                }`}
              >
                {btn.label}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ================= SECCIÓN 1: QUIÉNES SOMOS ================= */}
      <section id="quienes-somos" className="py-24 md:py-32 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Imagen Editorial */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/5] overflow-hidden bg-[#EAE3D5]">
              <img
                src="https://comidasbolivianas.org/imagenes/comidas/silpancho/silpancho-cuadrada.original.webp"
                alt="Esencia y tradición"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>

          {/* Narrativa */}
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#B85D3B] font-medium">
              Nuestra Historia
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-[#1C1A17] leading-tight">
              Quiénes Somos
            </h2>
            <div className="w-16 h-[1px] bg-[#C59B5F]" />
            <p className="text-[#4A453E] text-base md:text-lg leading-relaxed font-light">
              Somos un proyecto nacido del profundo amor por nuestra tierra, combinando
              la auténtica esencia tradicional con una presentación cuidada y cercana.
            </p>
            <p className="text-[#4A453E] text-base leading-relaxed font-light">
              Cada elemento está pensado para conectar historias, sabores y memoria,
              honrando el trabajo artesanal y la identidad cultural que nos define.
            </p>
          </div>
        </div>
      </section>

      {/* ================= SECCIÓN 2: NUESTRA PROPUESTA (INVERTIDA) ================= */}
      <section
        id="propuesta"
        className="py-24 md:py-32 px-6 bg-[#F2ECE1] border-y border-[#E2D9C8]"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Narrativa a la izquierda */}
          <div className="lg:col-span-6 order-2 lg:order-1 space-y-6">
            <p className="text-xs uppercase tracking-[0.28em] text-[#B85D3B] font-medium">
              Pureza & Detalle
            </p>
            <h2 className="font-serif text-4xl md:text-5xl text-[#1C1A17] leading-tight">
              Nuestra Propuesta
            </h2>
            <div className="w-16 h-[1px] bg-[#C59B5F]" />
            <p className="text-[#4A453E] text-base md:text-lg leading-relaxed font-light">
              Nos basamos en darle valor real a lo nuestro. Somos puristas tanto en
              nuestros procesos como en la estética, revalorizando técnicas heredadas
              de generación en generación.
            </p>
            <div className="pt-2">
              <a
                href="#experiencias"
                className="inline-block px-7 py-3.5 border border-[#1C1A17] text-xs uppercase tracking-[0.2em] hover:bg-[#1C1A17] hover:text-[#FAF7F2] transition-colors duration-300"
              >
                Explorar Experiencias
              </a>
            </div>
          </div>

          {/* Imagen a la derecha */}
          <div className="lg:col-span-6 order-1 lg:order-2">
            <div className="relative aspect-[4/3] overflow-hidden bg-[#EAE3D5]">
              <img
                src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=80"
                alt="Detalle artesanal"
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= SECCIÓN 3: HORARIOS Y UBICACIÓN ================= */}
      <section id="horarios" className="py-24 md:py-32 px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <p className="text-xs uppercase tracking-[0.28em] text-[#B85D3B]">
            Visítanos
          </p>
          <h2 className="font-serif text-4xl md:text-5xl text-[#1C1A17]">
            Atendemos & Ubícanos
          </h2>
          <div className="w-16 h-[1px] bg-[#C59B5F] mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Tarjeta Horarios */}
          <div className="bg-white/70 border border-[#E2D9C8] p-10 md:p-12 text-center space-y-6">
            <h3 className="font-serif text-2xl md:text-3xl text-[#1C1A17]">
              Horarios de Atención
            </h3>
            <div className="space-y-4 text-sm md:text-base text-[#4A453E]">
              <div>
                <p className="font-medium uppercase tracking-widest text-xs text-[#B85D3B] mb-1">
                  Turno Medio Día
                </p>
                <p>Martes a Domingo de 12:00 a 15:30</p>
              </div>
              <div className="w-8 h-[1px] bg-[#E2D9C8] mx-auto" />
              <div>
                <p className="font-medium uppercase tracking-widest text-xs text-[#B85D3B] mb-1">
                  Turno Noche
                </p>
                <p>Jueves, Viernes y Sábado de 19:00 a 22:00</p>
              </div>
            </div>
          </div>

          {/* Tarjeta Ubicación */}
          <div
            id="ubicacion"
            className="bg-white/70 border border-[#E2D9C8] p-10 md:p-12 text-center flex flex-col justify-between space-y-6"
          >
            <div className="space-y-4">
              <h3 className="font-serif text-2xl md:text-3xl text-[#1C1A17]">
                Ubicación
              </h3>
              <p className="text-[#4A453E] text-sm md:text-base leading-relaxed">
                Cochabamba, Bolivia
                <br />
                Zona Queru Queru / Av. Principal
              </p>
            </div>
            <div>
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-6 py-3 bg-[#1C1A17] hover:bg-[#B85D3B] text-[#FAF7F2] text-xs uppercase tracking-[0.18em] transition-colors duration-300"
              >
                Ver Ubicación en Google Maps
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FOOTER OSCURO EDITORIAL ================= */}
      <footer className="bg-[#1C1A17] text-[#E5DEC9] py-16 px-6 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 border-b border-white/10 pb-12">
          <div className="text-center md:text-left space-y-2">
            <p className="font-serif text-2xl tracking-[0.22em] uppercase text-[#FAF7F2]">
              NOVAMANTA
            </p>
            <p className="text-xs text-[#E5DEC9]/60 tracking-wider">
              Identidad, tradición y experiencia contemporánea.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6 text-xs uppercase tracking-[0.16em]">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="hover:text-[#C59B5F] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#E5DEC9]/50 gap-4">
          <p>© {new Date().getFullYear()} Novamanta. Todos los derechos reservados.</p>
          <div className="flex gap-4">
            {actionLinks.map((a) => (
              <a key={a.label} href={a.href} className="hover:text-[#FAF7F2]">
                {a.label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}