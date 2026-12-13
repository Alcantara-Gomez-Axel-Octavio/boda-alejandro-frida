import React, { useState } from 'react';
import {
  Gift,
  ShoppingBag,
  Landmark,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';

// Datos oficiales de Mesa de Regalos de Alejandro y Frida
const REGALOS_CONFIG = {
  liverpool: {
    evento: '60040726',
    url: 'https://mesaderegalos.liverpool.com.mx/milistaderegalos/60040726',
  },
  amazon: {
    url: 'https://www.amazon.com.mx/wedding/guest-view/355Z1ZEMEGX3H',
  },
  banco: {
    nombre: 'Nu',
    titular: 'Frida Sofia Allende',
    clabe: '638180010124165174',
    clabeFormateada: '6381 8001 0124 1651 74',
  },
};

/**
 * Copia texto al portapapeles con respaldo compatible con navegadores
 * embebidos móviles (WhatsApp / Instagram in-app browser).
 */
async function copiarAlPortapapeles(texto) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Continuar con fallback clásico
  }
  try {
    const area = document.createElement('textarea');
    area.value = texto;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Sección Editorial de Mesa de Regalos / Obsequios (100% Mobile-First)
 * Integrada dentro del Panel Familiar (boleto de confirmación) tras iniciar sesión.
 */
const MesaDeRegalos = () => {
  const [copiado, setCopiado] = useState(null);

  const manejarCopiar = async (clave, valor) => {
    const ok = await copiarAlPortapapeles(valor);
    if (ok) {
      setCopiado(clave);
      setTimeout(() => {
        setCopiado((prev) => (prev === clave ? null : prev));
      }, 2400);
    }
  };

  return (
    <section
      id="mesa-de-regalos"
      aria-label="Mesa de regalos y obsequios"
      className="mt-10 pt-8 border-t border-[#D8D0C5]"
    >
      {/* Encabezado editorial */}
      <div className="text-center mb-6">
        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.28em] text-[#9E7B42] font-semibold">
          <Gift className="w-3.5 h-3.5" />
          Mesa de Regalos · Obsequio
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#1C1512] mt-1">
          Un detalle para nuestro hogar
        </h2>
        <p className="mt-2 font-serif italic text-base text-[#2A1E17]/80 max-w-lg mx-auto leading-relaxed">
          Tu presencia es nuestro mayor regalo. Si deseas acompañarnos también
          con un obsequio, te compartimos con cariño nuestras opciones:
        </p>
      </div>

      <div className="space-y-3.5">
        {/* 1. LIVERPOOL (Tienda física + En línea) */}
        <article className="rounded-2xl bg-[#EFECE6]/75 border border-[#D8D0C5] p-4 sm:p-5 sombra-editorial">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F6F3EC] border border-[#B89152]/50 flex items-center justify-center text-[#9E7B42] shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-2xl text-[#1C1512] font-semibold leading-none">
                  Liverpool
                </h3>
                <p className="text-[11px] text-[#2A1E17]/70 mt-1">
                  En tienda física o compra en línea
                </p>
              </div>
            </div>
            <span className="text-[9px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full bg-[#B89152]/15 text-[#9E7B42] border border-[#B89152]/35 font-semibold shrink-0">
              Mesa de Regalos
            </span>
          </div>

          {/* Número de evento para compra en tienda física */}
          <div className="mt-4 rounded-xl bg-[#F6F3EC] border border-[#D8D0C5] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#9E7B42] font-semibold block">
                En tienda física · No. de evento
              </span>
              <span className="font-sans text-lg font-bold tracking-[0.14em] text-[#1C1512] tabular-nums">
                {REGALOS_CONFIG.liverpool.evento}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                manejarCopiar('liverpool', REGALOS_CONFIG.liverpool.evento)
              }
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-[11px] uppercase tracking-[0.14em] font-semibold inline-flex items-center gap-1.5 border transition active:scale-95 cursor-pointer shrink-0 ${
                copiado === 'liverpool'
                  ? 'bg-[#5C6453] text-[#F6F3EC] border-[#5C6453]'
                  : 'bg-[#EFECE6] text-[#1C1512] border-[#D8D0C5] hover:border-[#B89152]'
              }`}
            >
              {copiado === 'liverpool' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#9E7B42]" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>

          {/* Botón directo a lista en línea */}
          <a
            href={REGALOS_CONFIG.liverpool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 w-full min-h-[44px] rounded-xl bg-[#2A1E17] hover:bg-[#1C1512] text-[#F6F3EC] active:scale-[0.98] text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
          >
            <span>Ver lista en línea · Liverpool</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#B89152]" />
          </a>
        </article>

        {/* 2. AMAZON MÉXICO */}
        <article className="rounded-2xl bg-[#EFECE6]/75 border border-[#D8D0C5] p-4 sm:p-5 sombra-editorial">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F6F3EC] border border-[#B89152]/50 flex items-center justify-center text-[#9E7B42] shrink-0">
                <Gift className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-2xl text-[#1C1512] font-semibold leading-none">
                  Amazon México
                </h3>
                <p className="text-[11px] text-[#2A1E17]/70 mt-1">
                  Lista de bodas en línea con envío directo
                </p>
              </div>
            </div>
            <span className="text-[9px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full bg-[#B89152]/15 text-[#9E7B42] border border-[#B89152]/35 font-semibold shrink-0">
              En línea
            </span>
          </div>

          <a
            href={REGALOS_CONFIG.amazon.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full min-h-[44px] rounded-xl bg-[#2A1E17] hover:bg-[#1C1512] text-[#F6F3EC] active:scale-[0.98] text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center justify-center gap-2 transition shadow-sm"
          >
            <span>Ver lista en línea · Amazon</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#B89152]" />
          </a>
        </article>

        {/* 3. TRANSFERENCIA BANCARIA (BANCO NU) */}
        <article className="rounded-2xl bg-[#EFECE6]/75 border border-[#D8D0C5] p-4 sm:p-5 sombra-editorial">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F6F3EC] border border-[#B89152]/50 flex items-center justify-center text-[#9E7B42] shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-2xl text-[#1C1512] font-semibold leading-none">
                  Transferencia Bancaria
                </h3>
                <p className="text-[11px] text-[#2A1E17]/70 mt-1">
                  Banco {REGALOS_CONFIG.banco.nombre} · Sobre digital
                </p>
              </div>
            </div>
            <span className="text-[9px] uppercase tracking-[0.18em] px-2.5 py-1 rounded-full bg-[#5C6453]/15 text-[#5C6453] border border-[#5C6453]/30 font-semibold shrink-0">
              Banco {REGALOS_CONFIG.banco.nombre}
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-[#F6F3EC] border border-[#D8D0C5] p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#9E7B42] font-semibold">
                Titular
              </span>
              <span className="font-medium text-[#1C1512] text-right">
                {REGALOS_CONFIG.banco.titular}
              </span>
            </div>
            <div className="border-t border-[#D8D0C5]/70 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#9E7B42] font-semibold">
                CLABE Interbancaria
              </span>
              <span className="font-sans text-sm sm:text-base font-bold tracking-[0.08em] text-[#1C1512] tabular-nums select-all">
                {REGALOS_CONFIG.banco.clabeFormateada}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              manejarCopiar('clabe', REGALOS_CONFIG.banco.clabe)
            }
            className={`mt-3 w-full min-h-[44px] rounded-xl text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center justify-center gap-2 border transition active:scale-[0.98] cursor-pointer ${
              copiado === 'clabe'
                ? 'bg-[#5C6453] text-[#F6F3EC] border-[#5C6453]'
                : 'bg-[#F6F3EC] hover:bg-[#B89152]/18 text-[#1C1512] border-[#B89152]/70'
            }`}
          >
            {copiado === 'clabe' ? (
              <>
                <Check className="w-4 h-4" />
                <span>¡CLABE copiada!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#9E7B42]" />
                <span>Copiar CLABE (Nu)</span>
              </>
            )}
          </button>
        </article>
      </div>
    </section>
  );
};

export default MesaDeRegalos;
