import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ShieldCheck,
  LogIn,
  UserPlus,
  Sparkles,
  Database,
  Landmark,
  Lock,
  Building2,
  Server,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  KeyRound,
  Cpu,
  Cloud,
  Cookie,
  FileText
} from 'lucide-react';
import InterruptorTema from './InterruptorTema.jsx';
import BotonInstalarApp from './BotonInstalarApp.jsx';
import SugerenciaInstalarApp from './SugerenciaInstalarApp.jsx';

gsap.registerPlugin(ScrollTrigger);

const PASOS_ARQUITECTURA = [
  {
    numero: '01',
    titulo: 'Lectura OCR con Inteligencia Artificial',
    icono: Sparkles,
    descripcion:
      'Sube, arrastra o pega con Ctrl+V el capture del pago. Nuestra Inteligencia Artificial analiza la imagen en memoria RAM con un esquema estructurado para extraer el Order ID, TxID, monto y moneda sin guardar archivos en disco.'
  },
  {
    numero: '02',
    titulo: 'Bloqueo Anti-Duplicados en Base de Datos',
    icono: Database,
    descripcion:
      'Antes de consultar a Binance, el sistema verifica el índice compuesto único por empresa en la Base de Datos. Si el recibo ya fue cobrado anteriormente en tu cuenta, frena la operación con alerta HTTP 409.'
  },
  {
    numero: '03',
    titulo: 'Validación Oficial de Solo Lectura en Binance',
    icono: Landmark,
    descripcion:
      'El servidor firma peticiones HMAC-SHA256 con reloj sincronizado contra Binance Pay y el historial de depósitos/transferencias internas para confirmar dinero real acreditado y emitir reportes PDF.'
  }
];

const PILARES_SEGURIDAD = [
  {
    titulo: 'Cifrado AES-256-GCM en Reposo',
    icono: Lock,
    descripcion:
      'Las credenciales API de cada empresa se cifran en el servidor con vector de inicialización aleatorio y etiqueta autenticada antes de llegar a la Base de Datos. Nunca viajan descifradas al navegador.'
  },
  {
    titulo: 'Aislamiento Estricto por Empresa',
    icono: Building2,
    descripcion:
      'Cada empresa opera con su propia sesión JWT, su bóveda de credenciales independiente, su historial privado, sus reportes PDF y su propio candado anti-duplicados.'
  },
  {
    titulo: 'Restricción de IP Fija y Solo Lectura',
    icono: KeyRound,
    descripcion:
      'Compatible exclusivamente con el permiso "Habilitar Lectura (Enable Reading)" de Binance y listas blancas de IP fija en servidor, sin solicitar permisos de retiros ni trading.'
  }
];

const INTEGRACIONES_TERCEROS = [
  {
    nombre: 'Binance API',
    rol: 'Verificación Financiera Oficial',
    icono: Landmark,
    detalle:
      'Consulta en tiempo real Binance Pay (/sapi/v1/pay/transactions) y Depósitos (/sapi/v1/capital/deposit/hisrec) usando firma HMAC-SHA256 de solo lectura.'
  },
  {
    nombre: 'Inteligencia Artificial',
    rol: 'Extracción Visual Estructurada (OCR)',
    icono: Cpu,
    detalle:
      'Procesa capturas en memoria mediante Inteligencia Artificial para leer Order IDs, TxIDs, montos y confianza visual sin almacenamiento permanente.'
  },
  {
    nombre: 'Base de Datos',
    rol: 'Persistencia y Candado Anti-Duplicados',
    icono: Database,
    detalle:
      'Almacena registros auditados aislados por empresa, bóveda cifrada AES-256-GCM e índice único compuesto para bloquear reintentos concurrentes.'
  },
  {
    nombre: 'Servidor en la Nube',
    rol: 'Infraestructura Linux + Nginx',
    icono: Cloud,
    detalle:
      'Hospedaje en Servidor Linux dedicado detrás de proxy inverso Nginx con HTTPS e IP pública fija autorizable en las restricciones de API de Binance.'
  }
];

export default function PaginaBienvenida({
  alIrAIniciarSesion,
  alIrARegistrarEmpresa,
  alAbrirDocumentoLegal,
  alAbrirPreferenciasCookies
}) {
  const [escenarioSimulado, setEscenarioSimulado] = useState('aprobado'); // 'aprobado' | 'duplicado'

  const contenedorPrincipalRef = useRef(null);
  const seccionHeroRef = useRef(null);
  const capaGridFondoRef = useRef(null);
  const capaHaloAmbarRef = useRef(null);
  const capaHaloEsmeraldaRef = useRef(null);
  const maquetaHeroRef = useRef(null);

  useEffect(() => {
    const prefiereMovimientoReducido = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefiereMovimientoReducido) {
      return undefined;
    }

    const contexto = gsap.context(() => {
      // Animación de entrada escalonada en Hero
      gsap.from('.animar-entrada-hero', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      });

      // Parallax multicapa en fondo del Hero
      if (capaGridFondoRef.current && seccionHeroRef.current) {
        gsap.to(capaGridFondoRef.current, {
          y: 80,
          ease: 'none',
          scrollTrigger: {
            trigger: seccionHeroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      if (capaHaloAmbarRef.current && seccionHeroRef.current) {
        gsap.to(capaHaloAmbarRef.current, {
          y: -90,
          x: 24,
          ease: 'none',
          scrollTrigger: {
            trigger: seccionHeroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      if (capaHaloEsmeraldaRef.current && seccionHeroRef.current) {
        gsap.to(capaHaloEsmeraldaRef.current, {
          y: 110,
          x: -24,
          ease: 'none',
          scrollTrigger: {
            trigger: seccionHeroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      // Parallax sutil y escala suave en la maqueta interactiva de auditoría
      if (maquetaHeroRef.current && seccionHeroRef.current) {
        gsap.to(maquetaHeroRef.current, {
          y: -32,
          scale: 1.025,
          ease: 'none',
          scrollTrigger: {
            trigger: seccionHeroRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        });
      }

      // Revelado escalonado de secciones al desplazarse
      gsap.utils.toArray('.grupo-revelado').forEach((grupo) => {
        const tarjetas = grupo.querySelectorAll('.tarjeta-revelado');
        if (tarjetas.length === 0) return;

        gsap.from(tarjetas, {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: grupo,
            start: 'top 84%',
            once: true
          }
        });
      });
    }, contenedorPrincipalRef);

    return () => contexto.revert();
  }, []);

  const esSimulacionAprobada = escenarioSimulado === 'aprobado';

  return (
    <div
      ref={contenedorPrincipalRef}
      className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-100"
    >
      {/* Enlace de salto para navegación por teclado */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-amber-400 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950"
      >
        Ir al contenido principal
      </a>

      {/* 1. CABECERA PÚBLICA FIJA EN UNA SOLA FILA LIMPIA */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-300 dark:border-slate-800 dark:bg-[#0b0e11]/95">
        <div className="mx-auto flex w-full max-w-7xl flex-nowrap items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 shadow-sm dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400 sm:h-10 sm:w-10">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                Auditoría Binance IA
              </span>
              <span className="hidden text-[11px] font-medium text-slate-600 dark:text-slate-400 md:block">
                Verificación empresarial antifraude
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-nowrap items-center gap-2 sm:gap-2.5">
            <BotonInstalarApp className="hidden sm:inline-flex" />

            <InterruptorTema />

            {/* Botón compacto único en móvil (< 640px) */}
            <button
              type="button"
              onClick={alIrAIniciarSesion}
              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:hidden"
            >
              <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Entrar</span>
            </button>

            {/* Botones completos alineados en pantallas sm+ */}
            <button
              type="button"
              onClick={alIrAIniciarSesion}
              className="hidden min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:bg-slate-800 sm:inline-flex"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Iniciar Sesión</span>
            </button>

            <button
              type="button"
              onClick={alIrARegistrarEmpresa}
              className="hidden min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-400 px-3.5 py-2 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:inline-flex"
            >
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Registrar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Sugerencia automática de instalación PWA (debajo de la cabecera, sin tapar BannerCookies) */}
      <SugerenciaInstalarApp />

      <main id="contenido-principal" className="flex-1">
        {/* 2. SECCIÓN HERO CON PARALLAX MULTICAPA GSAP */}
        <section
          ref={seccionHeroRef}
          aria-labelledby="titulo-hero-principal"
          className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-slate-50 to-slate-100 py-12 transition-colors duration-300 dark:border-slate-800 dark:from-[#0b0e11] dark:via-[#0e1217] dark:to-[#0b0e11] sm:py-16 lg:py-24"
        >
          {/* Capa de fondo 1: Cuadrícula técnica */}
          <div
            ref={capaGridFondoRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(148, 163, 184, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.22) 1px, transparent 1px)',
              backgroundSize: '44px 44px'
            }}
          />

          {/* Capa de fondo 2: Halos luminosos ámbar y esmeralda */}
          <div
            ref={capaHaloAmbarRef}
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-amber-400/25 blur-3xl dark:bg-amber-500/15 sm:h-96 sm:w-96"
          />
          <div
            ref={capaHaloEsmeraldaRef}
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/15 sm:h-96 sm:w-96"
          />

          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-3 sm:px-6 lg:grid-cols-12 lg:gap-12">
            {/* Columna izquierda: Mensaje principal y CTAs */}
            <div className="min-w-0 space-y-5 lg:col-span-6">
              <div className="animar-entrada-hero inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-100 px-3.5 py-1.5 text-xs font-bold text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>3 días de prueba gratuita · Luego 5 USDT/mes por Binance Pay</span>
              </div>

              <h1
                id="titulo-hero-principal"
                className="animar-entrada-hero text-3xl font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl"
              >
                Confirma pagos de{' '}
                <span className="text-amber-700 dark:text-amber-400">Binance</span> en segundos y frena comprobantes duplicados
              </h1>

              <p className="animar-entrada-hero max-w-xl text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                Combina lectura visual con <strong className="text-slate-900 dark:text-white">Inteligencia Artificial</strong>, candado anti-duplicados aislado en <strong className="text-slate-900 dark:text-white">Base de Datos</strong> y verificación criptográfica directa contra la API oficial de tu cuenta Binance.
              </p>

              <div className="animar-entrada-hero flex flex-col gap-3 pt-1 sm:flex-row">
                <button
                  type="button"
                  onClick={alIrARegistrarEmpresa}
                  className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-md transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                >
                  <span>Registrar Gratis</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={alIrAIniciarSesion}
                  className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Iniciar Sesión</span>
                </button>
              </div>

              <div className="animar-entrada-hero flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  Llaves cifradas AES-256-GCM
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  Reportes ejecutivos en PDF
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Server className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                  Sin almacenamiento de imágenes en disco
                </span>
              </div>
            </div>

            {/* Columna derecha: Maqueta interactiva simulada con Parallax */}
            <div className="min-w-0 lg:col-span-6">
              <div
                ref={maquetaHeroRef}
                aria-label="Simulación interactiva del flujo de auditoría de pagos"
                className="animar-entrada-hero rounded-2xl border border-slate-200 bg-white p-4 shadow-xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-2xl sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                      Vista Previa del Motor de Auditoría
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Alterna el escenario para ver cómo actúa el sistema
                    </p>
                  </div>

                  <div
                    role="group"
                    aria-label="Escenario simulado de auditoría"
                    className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      aria-pressed={esSimulacionAprobada}
                      onClick={() => setEscenarioSimulado('aprobado')}
                      className={`min-h-[34px] cursor-pointer rounded-md px-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        esSimulacionAprobada
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      Aprobado
                    </button>
                    <button
                      type="button"
                      aria-pressed={!esSimulacionAprobada}
                      onClick={() => setEscenarioSimulado('duplicado')}
                      className={`min-h-[34px] cursor-pointer rounded-md px-2.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        !esSimulacionAprobada
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      Duplicado
                    </button>
                  </div>
                </div>

                {/* Flujo simulado en 3 capas */}
                <ol className="space-y-3 text-xs">
                  <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          1. Lectura de Inteligencia Artificial
                        </span>
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          Confianza: 99%
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-700 break-all dark:text-slate-300">
                        Order ID: 294857192837465120 · Binance Pay
                      </p>
                    </div>
                  </li>

                  <li
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      esSimulacionAprobada
                        ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
                        : 'border-amber-300 bg-amber-100/80 dark:border-amber-500/40 dark:bg-amber-500/15'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        esSimulacionAprobada
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-amber-200 text-amber-900 dark:bg-amber-500/30 dark:text-amber-200'
                      }`}
                    >
                      {esSimulacionAprobada ? (
                        <Database className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          2. Filtro Anti-Duplicados en Base de Datos
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            esSimulacionAprobada
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                              : 'bg-amber-200 text-amber-950 dark:bg-amber-500/30 dark:text-amber-200'
                          }`}
                        >
                          {esSimulacionAprobada ? 'Sin duplicidad' : 'Bloqueado HTTP 409'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
                        {esSimulacionAprobada
                          ? 'ID único disponible en el historial de la empresa.'
                          : 'Este comprobante ya fue cobrado previamente. Reintento contabilizado.'}
                      </p>
                    </div>
                  </li>

                  <li
                    className={`flex items-start gap-3 rounded-xl border p-3 ${
                      esSimulacionAprobada
                        ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/15'
                        : 'border-slate-200 bg-slate-50 opacity-65 dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-bold text-slate-900 dark:text-slate-100">
                          3. Confirmación API Binance
                        </span>
                        <span className="font-extrabold text-emerald-800 dark:text-emerald-300">
                          {esSimulacionAprobada ? '270.00 USDT' : 'Omitido'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
                        {esSimulacionAprobada
                          ? 'Pago confirmado en Binance Pay y blindado en el registro de la empresa.'
                          : 'La operación se detuvo en la capa anterior para proteger tu caja.'}
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 3. CÓMO FUNCIONA LA ARQUITECTURA (3 PASOS REALES) */}
        <section
          aria-labelledby="titulo-arquitectura"
          className="grupo-revelado mx-auto w-full max-w-7xl px-3 py-14 sm:px-6 lg:py-20"
        >
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              Flujo Técnico Verificable
            </span>
            <h2
              id="titulo-arquitectura"
              className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
            >
              Cómo funciona la arquitectura en 3 pasos reales
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Una captura de pantalla nunca es prueba suficiente. Cada cobro pasa por tres verificaciones técnicas secuenciales antes de quedar aprobado.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {PASOS_ARQUITECTURA.map((paso) => {
              const Icono = paso.icono;
              return (
                <article
                  key={paso.numero}
                  className="tarjeta-revelado flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
                        <Icono className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="font-mono text-xs font-extrabold text-amber-800 dark:text-amber-400">
                        PASO {paso.numero}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {paso.titulo}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                      {paso.descripcion}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. SEGURIDAD MULTIEMPRESA */}
        <section
          aria-labelledby="titulo-seguridad"
          className="grupo-revelado border-y border-slate-200 bg-white py-14 transition-colors duration-300 dark:border-slate-800 dark:bg-[#101318] lg:py-20"
        >
          <div className="mx-auto w-full max-w-7xl px-3 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                Diseño de Mínimo Privilegio
              </span>
              <h2
                id="titulo-seguridad"
                className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
              >
                Seguridad multiempresa desde la base de datos hasta la API
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Tus claves de Binance nunca se comparten entre cuentas ni se muestran nuevamente tras guardarse.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {PILARES_SEGURIDAD.map((pilar) => {
                const Icono = pilar.icono;
                return (
                  <article
                    key={pilar.titulo}
                    className="tarjeta-revelado rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] sm:p-6"
                  >
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-400">
                      <Icono className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {pilar.titulo}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                      {pilar.descripcion}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. INTEGRACIONES DE TERCEROS TRANSPARENTES */}
        <section
          aria-labelledby="titulo-integraciones"
          className="grupo-revelado mx-auto w-full max-w-7xl px-3 py-14 sm:px-6 lg:py-20"
        >
          <div className="mb-10 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-400">
              Transparencia Operativa
            </span>
            <h2
              id="titulo-integraciones"
              className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
            >
              Integraciones de terceros transparentes
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Conoce exactamente qué proveedor interviene en cada etapa de tu auditoría y con qué propósito técnico.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INTEGRACIONES_TERCEROS.map((servicio) => {
              const Icono = servicio.icono;
              return (
                <article
                  key={servicio.nombre}
                  className="tarjeta-revelado flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-400">
                    <Icono className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {servicio.nombre}
                  </h3>
                  <p className="mt-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-400">
                    {servicio.rol}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {servicio.detalle}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Plan transparente: 3 días gratis + 5 USDT/mes */}
        <section
          aria-labelledby="titulo-plan-transparente"
          className="grupo-revelado mx-auto w-full max-w-7xl px-3 pb-16 sm:px-6"
        >
          <div className="tarjeta-revelado rounded-2xl border border-amber-300 bg-white p-6 shadow-sm transition-colors duration-300 dark:border-amber-500/35 dark:bg-[#181a20] dark:shadow-none sm:p-10">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="space-y-3 text-center lg:col-span-7 lg:text-left">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Plan Único Transparente
                </span>
                <h2
                  id="titulo-plan-transparente"
                  className="text-xl font-extrabold text-slate-900 dark:text-white sm:text-3xl"
                >
                  Empieza con 3 días de prueba gratuita
                </h2>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                  Al registrar tu empresa obtienes acceso completo durante{' '}
                  <strong className="text-slate-900 dark:text-white">3 días sin costo</strong> para auditar pagos reales con Inteligencia Artificial, bloqueo anti-duplicados y reportes PDF. Al finalizar la prueba, mantén tu cuenta activa con una suscripción mensual de{' '}
                  <strong className="text-slate-900 dark:text-white">5 USDT</strong> pagadera directamente con{' '}
                  <strong className="text-slate-900 dark:text-white">Binance Pay</strong> y activación automática en segundos.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                  Suscripción Empresarial
                </p>
                <div className="mt-2 flex items-baseline justify-center gap-1.5">
                  <span className="text-4xl font-black text-slate-900 dark:text-white">5 USDT</span>
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                    / mes
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                  Incluye 3 días iniciales gratis · Pago directo vía Binance Pay
                </p>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row lg:flex-col">
                  <button
                    type="button"
                    onClick={alIrARegistrarEmpresa}
                    className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Probar 3 Días Gratis</span>
                  </button>
                  <button
                    type="button"
                    onClick={alIrAIniciarSesion}
                    className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    <span>Iniciar Sesión</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 6. PIE DE PÁGINA CON ENLACES LEGALES Y PREFERENCIAS DE COOKIES */}
      <footer className="border-t border-slate-200 bg-white py-8 transition-colors duration-300 dark:border-slate-800 dark:bg-[#0b0e11]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Auditoría Binance IA
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Herramienta independiente de verificación empresarial. No afiliada oficialmente con Binance Holdings Ltd.
            </p>
          </div>

          <nav
            aria-label="Enlaces legales y privacidad"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs"
          >
            <button
              type="button"
              onClick={() => alAbrirDocumentoLegal('privacidad')}
              className="min-h-[38px] cursor-pointer font-semibold text-slate-700 underline-offset-4 hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-300 dark:hover:text-amber-400"
            >
              Política de Privacidad
            </button>
            <button
              type="button"
              onClick={() => alAbrirDocumentoLegal('terminos')}
              className="min-h-[38px] cursor-pointer font-semibold text-slate-700 underline-offset-4 hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-300 dark:hover:text-amber-400"
            >
              Términos y Condiciones
            </button>
            <button
              type="button"
              onClick={() => alAbrirDocumentoLegal('cookies')}
              className="min-h-[38px] cursor-pointer font-semibold text-slate-700 underline-offset-4 hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-300 dark:hover:text-amber-400"
            >
              Política de Cookies
            </button>
            <button
              type="button"
              onClick={alAbrirPreferenciasCookies}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 font-bold text-slate-800 transition-colors hover:border-amber-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-200 dark:hover:border-amber-500/60"
            >
              <Cookie className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <span>Preferencias de Cookies</span>
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
