import { useEffect, useRef, useState } from 'react';
import { Download, Smartphone, Share, X } from 'lucide-react';

const detectarEsIOS = () => {
  if (typeof window === 'undefined') return false;
  const agente = window.navigator.userAgent || '';
  const esDispositivoApple = /iphone|ipad|ipod/i.test(agente);
  const esIpadModerno =
    window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return esDispositivoApple || esIpadModerno;
};

const detectarModoStandalone = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
};

export default function BotonInstalarApp({ compacto = false, className = '' }) {
  const [eventoInstalacion, setEventoInstalacion] = useState(() =>
    typeof window !== 'undefined' ? window.__eventoInstalacionPWA || null : null
  );
  const [esIOS, setEsIOS] = useState(false);
  const [yaInstalada, setYaInstalada] = useState(false);
  const [mostrarGuiaIOS, setMostrarGuiaIOS] = useState(false);

  const elementoPrevioRef = useRef(null);
  const botonCerrarGuiaRef = useRef(null);

  useEffect(() => {
    setEsIOS(detectarEsIOS());
    setYaInstalada(detectarModoStandalone());

    if (window.__eventoInstalacionPWA) {
      setEventoInstalacion(window.__eventoInstalacionPWA);
    }

    const manejarAntesDeInstalar = (evento) => {
      evento.preventDefault();
      window.__eventoInstalacionPWA = evento;
      setEventoInstalacion(evento);
    };

    const manejarAppInstalada = () => {
      window.__eventoInstalacionPWA = null;
      setEventoInstalacion(null);
      setYaInstalada(true);
      setMostrarGuiaIOS(false);
    };

    window.addEventListener('beforeinstallprompt', manejarAntesDeInstalar);
    window.addEventListener('appinstalled', manejarAppInstalada);

    return () => {
      window.removeEventListener('beforeinstallprompt', manejarAntesDeInstalar);
      window.removeEventListener('appinstalled', manejarAppInstalada);
    };
  }, []);

  useEffect(() => {
    if (!mostrarGuiaIOS) return undefined;

    elementoPrevioRef.current = document.activeElement;
    botonCerrarGuiaRef.current?.focus();

    const manejarTecla = (evento) => {
      if (evento.key === 'Escape') {
        setMostrarGuiaIOS(false);
      }
    };

    window.addEventListener('keydown', manejarTecla);
    return () => {
      window.removeEventListener('keydown', manejarTecla);
      if (elementoPrevioRef.current && typeof elementoPrevioRef.current.focus === 'function') {
        elementoPrevioRef.current.focus();
      }
    };
  }, [mostrarGuiaIOS]);

  if (yaInstalada || (!eventoInstalacion && !esIOS)) {
    return null;
  }

  const manejarClicInstalar = async () => {
    const eventoActivo = eventoInstalacion || window.__eventoInstalacionPWA;
    if (eventoActivo) {
      eventoActivo.prompt();
      const resultado = await eventoActivo.userChoice;
      if (resultado?.outcome === 'accepted') {
        window.__eventoInstalacionPWA = null;
        setEventoInstalacion(null);
      }
      return;
    }

    if (esIOS) {
      setMostrarGuiaIOS(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={manejarClicInstalar}
        aria-label="Instalar aplicación en el dispositivo"
        title="Instalar App"
        className={`inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-100 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25 ${
          compacto ? 'px-2.5 sm:px-3' : 'px-3 sm:px-3.5 sm:text-sm'
        } ${className}`}
      >
        {esIOS ? (
          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span className={compacto ? 'hidden min-[480px]:inline' : ''}>Instalar App</span>
      </button>

      {/* Cuadro explicativo accesible para Safari en iPhone/iPad */}
      {mostrarGuiaIOS && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-guia-instalar-ios"
          onClick={(evento) => {
            if (evento.target === evento.currentTarget) {
              setMostrarGuiaIOS(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-100">
            <button
              ref={botonCerrarGuiaRef}
              type="button"
              onClick={() => setMostrarGuiaIOS(false)}
              aria-label="Cerrar instrucciones de instalación"
              className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>

            <h2
              id="titulo-guia-instalar-ios"
              className="text-base font-extrabold text-slate-900 dark:text-slate-100"
            >
              Instalar en iPhone / iPad
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
              Toca el botón{' '}
              <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                <Share className="inline h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                Compartir
              </strong>{' '}
              en Safari y selecciona{' '}
              <strong className="text-slate-900 dark:text-white">
                &lsquo;Agregar a pantalla de inicio&rsquo;
              </strong>
              .
            </p>

            <button
              type="button"
              onClick={() => setMostrarGuiaIOS(false)}
              className="mt-4 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
