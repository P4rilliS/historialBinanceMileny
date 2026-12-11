import { useEffect, useState } from 'react';
import { Download, X, Share, MoreVertical, Smartphone } from 'lucide-react';

const CLAVE_SESION_CERRADA = 'sugerencia_pwa_cerrada';

const detectarEsIOS = () => {
  if (typeof window === 'undefined') return false;
  const agente = window.navigator.userAgent || '';
  const esDispositivoApple = /iphone|ipad|ipod/i.test(agente);
  const esIpadModerno =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return esDispositivoApple || esIpadModerno;
};

const detectarEstaInstalada = () => {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
};

export default function SugerenciaInstalarApp() {
  const [visible, setVisible] = useState(false);
  const [eventoInstalacion, setEventoInstalacion] = useState(() =>
    typeof window !== 'undefined' ? window.__eventoInstalacionPWA || null : null
  );
  const [esIOS, setEsIOS] = useState(false);
  const [esperaFinalizada, setEsperaFinalizada] = useState(false);
  const [mostrarGuiaAlternativa, setMostrarGuiaAlternativa] = useState(false);

  useEffect(() => {
    if (detectarEstaInstalada()) {
      setVisible(false);
      return undefined;
    }

    try {
      if (window.sessionStorage.getItem(CLAVE_SESION_CERRADA) === '1') {
        return undefined;
      }
    } catch {
      // Continuar si sessionStorage está restringido
    }

    setEsIOS(detectarEsIOS());

    if (window.__eventoInstalacionPWA) {
      setEventoInstalacion(window.__eventoInstalacionPWA);
    }

    const manejarAntesDeInstalar = (evento) => {
      evento.preventDefault();
      window.__eventoInstalacionPWA = evento;
      setEventoInstalacion(evento);
      setMostrarGuiaAlternativa(false);
    };

    const manejarAppInstalada = () => {
      window.__eventoInstalacionPWA = null;
      setEventoInstalacion(null);
      setVisible(false);
    };

    window.addEventListener('beforeinstallprompt', manejarAntesDeInstalar);
    window.addEventListener('appinstalled', manejarAppInstalada);

    // Aparece automáticamente tras ~1 segundo
    const temporizadorAparicion = setTimeout(() => {
      if (!detectarEstaInstalada()) {
        setVisible(true);
      }
    }, 1000);

    // Marca tras 2 segundos si no llegó beforeinstallprompt (otros navegadores móviles)
    const temporizadorEsperaPrompt = setTimeout(() => {
      setEsperaFinalizada(true);
    }, 2000);

    return () => {
      clearTimeout(temporizadorAparicion);
      clearTimeout(temporizadorEsperaPrompt);
      window.removeEventListener('beforeinstallprompt', manejarAntesDeInstalar);
      window.removeEventListener('appinstalled', manejarAppInstalada);
    };
  }, []);

  const cerrarSugerencia = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(CLAVE_SESION_CERRADA, '1');
    } catch {
      // Silencioso si sessionStorage no está disponible
    }
  };

  const manejarInstalar = async () => {
    const eventoActivo = eventoInstalacion || window.__eventoInstalacionPWA;

    if (eventoActivo) {
      eventoActivo.prompt();
      const eleccion = await eventoActivo.userChoice;
      if (eleccion?.outcome === 'accepted') {
        window.__eventoInstalacionPWA = null;
        setEventoInstalacion(null);
        setVisible(false);
      }
      return;
    }

    if (!esIOS && esperaFinalizada) {
      setMostrarGuiaAlternativa(true);
    } else if (!esIOS) {
      setMostrarGuiaAlternativa(true);
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Sugerencia para instalar la aplicación"
      className="sticky top-[63px] z-30 w-full px-3 pt-3 sm:top-[69px] sm:px-6"
    >
      <div className="relative mx-auto w-full max-w-7xl rounded-2xl border border-amber-300 bg-white/95 p-3.5 text-slate-900 shadow-lg backdrop-blur-md transition-colors duration-300 dark:border-amber-500/40 dark:bg-[#181a20]/95 dark:text-slate-100 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Identidad visual + textos */}
          <div className="flex min-w-0 items-start gap-3 pr-8 sm:items-center sm:pr-0">
            <img
              src="/icono-192.png"
              alt="Ícono de la aplicación Auditoría Binance IA"
              className="h-11 w-11 shrink-0 rounded-xl border border-amber-300/80 bg-[#0b0e11] object-cover shadow-sm dark:border-amber-500/40"
            />
            <div className="min-w-0">
              <h2 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 sm:text-sm">
                Instala nuestra App en tu teléfono
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-700 dark:text-slate-300 sm:text-xs">
                Accede directo desde tu pantalla de inicio y audita pagos en segundos.
              </p>

              {/* Guía rápida directa para Safari en iOS */}
              {esIOS && (
                <p className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                  <Share className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>
                    Toca el botón <strong>Compartir (↑)</strong> abajo en Safari y selecciona{' '}
                    <strong>&lsquo;Agregar a pantalla de inicio&rsquo;</strong>.
                  </span>
                </p>
              )}

              {/* Guía clara de 1 línea para otros navegadores sin beforeinstallprompt */}
              {!esIOS && mostrarGuiaAlternativa && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-2 inline-flex flex-wrap items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200"
                >
                  <MoreVertical className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  <span>
                    Abre el menú <strong>(⋮)</strong> de tu navegador y toca{' '}
                    <strong>&lsquo;Instalar aplicación&rsquo;</strong> o{' '}
                    <strong>&lsquo;Añadir a pantalla de inicio&rsquo;</strong>.
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Botón de acción principal + cierre en escritorio */}
          <div className="flex shrink-0 items-center gap-2">
            {!esIOS ? (
              <button
                type="button"
                onClick={manejarInstalar}
                className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:w-auto sm:text-sm"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Descargar e Instalar App</span>
              </button>
            ) : (
              <span className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/20 dark:text-amber-300">
                <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Compatible con iOS</span>
              </span>
            )}

            <button
              type="button"
              onClick={cerrarSugerencia}
              aria-label="Cerrar sugerencia de instalación"
              className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white sm:flex"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Botón discreto X en esquina superior derecha para móvil */}
        <button
          type="button"
          onClick={cerrarSugerencia}
          aria-label="Cerrar sugerencia de instalación"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white sm:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
