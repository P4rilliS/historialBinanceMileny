import {
  ShieldCheck,
  ScanSearch,
  History,
  KeyRound,
  LogOut,
  Building2,
  CreditCard,
  Crown,
  Clock,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import InterruptorTema from './InterruptorTema.jsx';
import BotonInstalarApp from './BotonInstalarApp.jsx';

const PESTANAS_EMPRESA = [
  {
    id: 'verificar',
    etiqueta: 'Verificar Pago',
    etiquetaCorta: 'Verificar',
    icono: ScanSearch
  },
  {
    id: 'historial',
    etiqueta: 'Historial y Reportes',
    etiquetaCorta: 'Historial',
    icono: History
  },
  {
    id: 'configurar',
    etiqueta: 'Configurar APIs',
    etiquetaCorta: 'APIs',
    icono: KeyRound
  }
];

const PESTANAS_SUPERADMIN = [
  {
    id: 'superadmin',
    etiqueta: 'Empresas y Membresías',
    etiquetaCorta: 'Empresas',
    icono: Crown
  },
  {
    id: 'historial',
    etiqueta: 'Historial',
    etiquetaCorta: 'Historial',
    icono: History
  },
  {
    id: 'configurar',
    etiqueta: 'Configurar APIs',
    etiquetaCorta: 'APIs',
    icono: KeyRound
  }
];

const calcularResumenSuscripcion = (empresa, infoSuscripcion) => {
  const estado =
    infoSuscripcion?.estadoSuscripcion || empresa?.estadoSuscripcion || 'prueba';
  const fechaVenc =
    infoSuscripcion?.fechaVencimientoSuscripcion ||
    empresa?.fechaVencimientoSuscripcion;

  let diasRestantes = infoSuscripcion?.diasRestantes;
  let horasRestantes = infoSuscripcion?.horasRestantes;

  if (diasRestantes === undefined && fechaVenc) {
    const diffMs = Math.max(0, new Date(fechaVenc).getTime() - Date.now());
    horasRestantes = Math.ceil(diffMs / (1000 * 60 * 60));
    diasRestantes = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  if (estado === 'suspendida') {
    return {
      texto: 'Cuenta suspendida',
      estilo:
        'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200',
      Icono: AlertTriangle
    };
  }

  if (estado === 'vencida' || (diasRestantes !== undefined && diasRestantes <= 0)) {
    return {
      texto: 'Suscripción vencida',
      estilo:
        'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200',
      Icono: AlertTriangle
    };
  }

  if (estado === 'prueba') {
    const etiquetaTiempo =
      horasRestantes !== undefined && horasRestantes <= 24
        ? `${horasRestantes} h restante${horasRestantes === 1 ? '' : 's'}`
        : `${diasRestantes ?? 3} día${(diasRestantes ?? 3) === 1 ? '' : 's'} restante${(diasRestantes ?? 3) === 1 ? '' : 's'}`;
    return {
      texto: `Prueba gratuita: ${etiquetaTiempo}`,
      estilo:
        'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-200',
      Icono: Clock
    };
  }

  return {
    texto:
      diasRestantes !== undefined
        ? `Membresía activa (${diasRestantes} día${diasRestantes === 1 ? '' : 's'})`
        : 'Membresía activa',
    estilo:
      'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    Icono: CheckCircle2
  };
};

export default function BarraNavegacion({
  pestanaActiva,
  alCambiarPestana,
  empresa,
  infoSuscripcion,
  alAbrirMembresia,
  alCerrarSesion
}) {
  const esSuperAdmin = empresa?.rol === 'superadmin';
  const binancePendiente = empresa && !empresa.binanceConfigurado;

  const pestanas = esSuperAdmin ? PESTANAS_SUPERADMIN : PESTANAS_EMPRESA;

  const badgeSuscripcion = !esSuperAdmin
    ? calcularResumenSuscripcion(empresa, infoSuscripcion)
    : null;
  const IconoSuscripcion = badgeSuscripcion?.Icono || Clock;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-300 dark:border-slate-800 dark:bg-[#0b0e11]/95">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5 px-3 py-3 sm:px-6 lg:py-3.5">
        {/* Fila 1: Identidad + Navegación escritorio + Controles */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          {/* Identidad + empresa activa + controles compactos en móvil (una sola fila limpia) */}
          <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => alCambiarPestana(esSuperAdmin ? 'superadmin' : 'verificar')}
              className="flex min-h-[40px] min-w-0 cursor-pointer items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:gap-2.5"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 shadow-sm dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400 sm:h-10 sm:w-10">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base lg:text-lg">
                  Auditoría Binance IA
                </h1>
                <div className="flex min-w-0 items-center gap-1 text-[11px] text-amber-800 dark:text-amber-400 sm:text-xs">
                  {esSuperAdmin ? (
                    <Crown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate font-semibold">
                    {empresa?.nombreEmpresa || 'Empresa'}
                    {esSuperAdmin ? ' · Super Admin' : ''}
                  </span>
                </div>
              </div>
            </button>

            {/* Controles compactos en móvil/tablet sin amontonar (320px–1023px) */}
            <div className="flex shrink-0 flex-nowrap items-center gap-2 lg:hidden">
              <BotonInstalarApp compacto className="hidden sm:inline-flex" />
              <InterruptorTema />

              <button
                type="button"
                onClick={alCerrarSesion}
                className="flex h-10 min-w-[40px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 sm:px-3"
                title="Cerrar Sesión"
                aria-label="Cerrar Sesión"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>

          {/* Pestañas de navegación responsivas */}
          <nav
            aria-label="Navegación principal"
            className="grid w-full grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] lg:flex lg:w-auto lg:items-center"
          >
            {pestanas.map((pestana) => {
              const Icono = pestana.icono;
              const activa = pestanaActiva === pestana.id;
              const mostrarAlertaPendiente = pestana.id === 'configurar' && binancePendiente;

              return (
                <button
                  key={pestana.id}
                  type="button"
                  onClick={() => alCambiarPestana(pestana.id)}
                  className={`relative flex min-h-[42px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-1.5 py-2 text-[11px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-3.5 sm:text-sm ${
                    activa
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : pestana.destacada
                        ? 'bg-amber-100/70 text-amber-900 hover:bg-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate sm:hidden">{pestana.etiquetaCorta}</span>
                  <span className="hidden truncate sm:inline">{pestana.etiqueta}</span>
                  {mostrarAlertaPendiente && !activa && (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400"
                      title="Falta configurar tus claves de Binance"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Instalar App + Interruptor de tema + Cerrar Sesión en escritorio */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <BotonInstalarApp />
            <InterruptorTema />

            <button
              type="button"
              onClick={alCerrarSesion}
              className="flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>

        {/* Fila 2 (solo cuentas de empresa): Indicador de suscripción + botón Membresía / Pagar */}
        {!esSuperAdmin && badgeSuscripcion && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 dark:border-slate-800/80">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold sm:text-xs ${badgeSuscripcion.estilo}`}
            >
              <IconoSuscripcion className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{badgeSuscripcion.texto}</span>
            </span>

            <button
              type="button"
              onClick={alAbrirMembresia}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Membresía / Pagar</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
