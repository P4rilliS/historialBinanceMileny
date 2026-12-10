import { useEffect, useState } from 'react';
import { Cookie, ShieldCheck } from 'lucide-react';
import {
  obtenerConsentimientoCookies,
  guardarConsentimientoCookies,
  inicializarAnaliticasSiAplica
} from '../utilidades/gestorAnaliticas.js';

export default function BannerCookies({
  forzarVisible = false,
  alCerrarPreferencias,
  alAbrirPoliticaCookies
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const preferenciaActual = obtenerConsentimientoCookies();
    if (preferenciaActual === 'todas') {
      inicializarAnaliticasSiAplica();
    }
    setVisible(preferenciaActual === null || forzarVisible);
  }, [forzarVisible]);

  const manejarEleccion = (preferencia) => {
    guardarConsentimientoCookies(preferencia);
    setVisible(false);
    if (alCerrarPreferencias) {
      alCerrarPreferencias();
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <aside
      role="region"
      aria-label="Aviso de privacidad y consentimiento de cookies"
      className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-2xl border border-slate-300 bg-white p-4 text-slate-900 shadow-2xl transition-colors duration-300 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Privacidad y Almacenamiento Local
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Sin rastreo por defecto
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              Utilizamos almacenamiento técnico estrictamente necesario para mantener tu sesión JWT y recordar tu preferencia de Modo Claro/Oscuro.{' '}
              <strong className="text-slate-900 dark:text-white">
                No activamos analíticas de seguimiento ni cookies publicitarias sin tu permiso.
              </strong>{' '}
              <button
                type="button"
                onClick={alAbrirPoliticaCookies}
                className="cursor-pointer font-bold text-amber-800 underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400 dark:hover:text-amber-300"
              >
                Política de Cookies
              </button>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 min-[420px]:flex-row lg:shrink-0">
          <button
            type="button"
            onClick={() => manejarEleccion('solo_esenciales')}
            className="flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:text-sm"
          >
            Solo esenciales
          </button>

          <button
            type="button"
            onClick={() => manejarEleccion('todas')}
            className="flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:text-sm"
          >
            Aceptar todas
          </button>
        </div>
      </div>
    </aside>
  );
}
