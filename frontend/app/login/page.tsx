"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface CredencialUsuario {
  usuario: string;
  password: string;
  nombre: string;
  rol: "mesero" | "cocina" | "admin";
  cargo: string;
}

const USUARIOS_SISTEMA: CredencialUsuario[] = [
  {
    usuario: "mesero@elvalle.bo",
    password: "123",
    nombre: "Carlos Mamani",
    rol: "mesero",
    cargo: "Mesero / Caja",
  },
  {
    usuario: "cocina@elvalle.bo",
    password: "123",
    nombre: "Doña Elena",
    rol: "cocina",
    cargo: "Jefa de Cocina / Barra",
  },
  {
    usuario: "admin@elvalle.bo",
    password: "123",
    nombre: "Andrés (Gerencia)",
    rol: "admin",
    cargo: "Administrador General",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const manejarLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const encontrado = USUARIOS_SISTEMA.find(
      (u) =>
        u.usuario.toLowerCase() === usuario.trim().toLowerCase() &&
        u.password === password
    );

    if (!encontrado) {
      setError("Credenciales incorrectas. Verifica tu usuario y contraseña.");
      return;
    }

    // Guardar sesión en sessionStorage y redirigir a su ventana correspondiente
    sessionStorage.setItem("novamanta_sesion", JSON.stringify(encontrado));
    router.push("/operaciones");
  };

  const autocompletar = (cred: CredencialUsuario) => {
    setUsuario(cred.usuario);
    setPassword(cred.password);
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#1C1A17] text-[#FAF7F2] flex flex-col justify-between px-6 py-8">
      {/* Encabezado */}
      <div className="max-w-6xl w-full mx-auto flex justify-between items-center">
        <Link
          href="/"
          className="text-xs uppercase tracking-[0.2em] text-[#C59B5F] hover:underline"
        >
          ← Volver al inicio
        </Link>
        <span className="font-serif text-xl tracking-[0.22em] uppercase">
          SILPANCHERÍA EL VALLE
        </span>
      </div>

      {/* Tarjeta Central de Login */}
      <div className="max-w-md w-full mx-auto bg-[#FAF7F2] text-[#1C1A17] p-8 sm:p-10 border border-[#C59B5F]/40 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs uppercase tracking-[0.28em] text-[#B85D3B] font-medium">
            Acceso Restringido
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl">Iniciar Sesión</h1>
          <p className="text-xs text-[#4A453E]">
            Ingresa tus credenciales para acceder a tu estación de trabajo.
          </p>
        </div>

        <form onSubmit={manejarLogin} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#4A453E] mb-1.5">
              Usuario / Correo Institucional
            </label>
            <input
              type="text"
              required
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="ej. mesero@elvalle.bo"
              className="w-full border border-[#E2D9C8] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#B85D3B]"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#4A453E] mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-[#E2D9C8] bg-white px-4 py-3 text-sm focus:outline-none focus:border-[#B85D3B]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3.5 bg-[#B85D3B] hover:bg-[#9E4B2C] text-white text-xs uppercase tracking-[0.2em] font-medium transition"
          >
            Ingresar al Sistema
          </button>
        </form>

        {/* Accesos rápidos para pruebas / Jurado */}
        <div className="pt-5 border-t border-[#E2D9C8] space-y-2.5">
          <p className="text-[11px] uppercase tracking-widest text-[#4A453E] text-center">
            Credenciales de Prueba (Clic para rellenar)
          </p>
          <div className="grid grid-cols-1 gap-2">
            {USUARIOS_SISTEMA.map((u) => (
              <button
                key={u.rol}
                type="button"
                onClick={() => autocompletar(u)}
                className="flex items-center justify-between text-left px-3 py-2 bg-[#F2ECE1] hover:bg-[#E5DEC9] border border-[#E2D9C8] text-xs transition"
              >
                <span className="font-semibold text-[#1C1A17]">{u.cargo}</span>
                <span className="text-[#4A453E] font-mono text-[11px]">
                  {u.usuario} / 123
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-[#E5DEC9]/40">
        Sistema de Gestión Inteligente • Hackathon Cochabamba 2026
      </p>
    </div>
  );
}