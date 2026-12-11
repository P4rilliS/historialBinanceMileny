import { useEffect, useState } from 'react';
import {
  Crown,
  Settings,
  Building2,
  Receipt,
  RefreshCw,
  DollarSign,
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Copy,
  Check,
  Save,
  Eye,
  EyeOff,
  Search,
  PlusCircle,
  Ban,
  PlayCircle,
  Loader2,
  KeyRound,
  Lock,
  Wallet,
  X
} from 'lucide-react';
import {
  obtenerPanelSuperAdmin,
  guardarConfiguracionPlataforma,
  actualizarSuscripcionEmpresa
} from '../servicios/apiPagos.js';
import { formatearFechaHora, formatearMonto } from '../utilidades/formato.js';

const IP_SERVIDOR_CONFIANZA = '5.222.94.239';

const PESTANAS_ADMIN = [
  { id: 'empresas', etiqueta: 'Empresas Registradas', corta: 'Empresas', icono: Building2 },
  { id: 'configuracion', etiqueta: 'Cobros y Tarifas', corta: 'Cobros', icono: Settings },
  { id: 'pagos', etiqueta: 'Pagos Recibidos (USDT)', corta: 'Pagos USDT', icono: Receipt }
];

const formatearDolar = (valor) => `$${Number(valor || 0).toFixed(2)} USDT`;

export default function PanelSuperAdmin() {
  const [pestanaAdmin, setPestanaAdmin] = useState('empresas');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const [metricas, setMetricas] = useState({
    totalEmpresas: 0,
    enPrueba: 0,
    activas: 0,
    vencidas: 0,
    suspendidas: 0,
    totalUsdtRecaudado: 0,
    cantidadPagosAprobados: 0
  });
  const [empresas, setEmpresas] = useState([]);
  const [pagosSuscripcion, setPagosSuscripcion] = useState([]);
  const [configActual, setConfigActual] = useState(null);

  // Formulario de configuración global
  const [binancePayId, setBinancePayId] = useState('58970158');
  const [nombreReceptorPay, setNombreReceptorPay] = useState('');
  const [instruccionesPago, setInstruccionesPago] = useState('');
  const [montoMensualUsdt, setMontoMensualUsdt] = useState('5');
  const [diasPruebaGratuita, setDiasPruebaGratuita] = useState('3');
  const [apiKeyBinance, setApiKeyBinance] = useState('');
  const [secretKeyBinance, setSecretKeyBinance] = useState('');
  const [mostrarLlaves, setMostrarLlaves] = useState(false);
  const [guardandoConfig, setGuardandoConfig] = useState(false);
  const [mensajeConfigOk, setMensajeConfigOk] = useState('');
  const [mensajeConfigError, setMensajeConfigError] = useState('');
  const [ipCopiada, setIpCopiada] = useState(false);

  // Filtros y acciones en pestaña Empresas
  const [busquedaEmpresa, setBusquedaEmpresa] = useState('');
  const [filtroEstadoEmpresa, setFiltroEstadoEmpresa] = useState('TODAS');
  const [procesandoEmpresaId, setProcesandoEmpresaId] = useState('');
  const [mensajeAccionEmpresa, setMensajeAccionEmpresa] = useState('');

  // Modal de abono manual en USDT
  const [empresaAbonoModal, setEmpresaAbonoModal] = useState(null);
  const [montoAbonoManual, setMontoAbonoManual] = useState('');
  const [errorAbonoManual, setErrorAbonoManual] = useState('');

  const cargarPanel = async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const datos = await obtenerPanelSuperAdmin();
      setMetricas(datos.metricas || {});
      setEmpresas(datos.empresas || []);
      setPagosSuscripcion(datos.pagosSuscripcion || []);
      if (datos.configuracion) {
        setConfigActual(datos.configuracion);
        setBinancePayId(datos.configuracion.binancePayId || '58970158');
        setNombreReceptorPay(datos.configuracion.nombreReceptorPay || '');
        setInstruccionesPago(datos.configuracion.instruccionesPago || '');
        setMontoMensualUsdt(String(datos.configuracion.montoMensualUsdt ?? 5));
        setDiasPruebaGratuita(String(datos.configuracion.diasPruebaGratuita ?? 3));
      }
    } catch (error) {
      setErrorCarga(
        error?.response?.data?.mensaje ||
          'No se pudo cargar el Panel de Super Administrador.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPanel();
  }, []);

  const copiarIp = async () => {
    try {
      await navigator.clipboard.writeText(IP_SERVIDOR_CONFIANZA);
      setIpCopiada(true);
      setTimeout(() => setIpCopiada(false), 2000);
    } catch {
      // Silencioso
    }
  };

  const manejarGuardarConfiguracion = async (evento) => {
    evento.preventDefault();
    setMensajeConfigOk('');
    setMensajeConfigError('');

    const envioAlguno = Boolean(apiKeyBinance.trim() || secretKeyBinance.trim());
    if (envioAlguno && (!apiKeyBinance.trim() || !secretKeyBinance.trim())) {
      setMensajeConfigError(
        'Para configurar o rotar tus llaves de cobro debes completar tanto API Key como Secret Key.'
      );
      return;
    }

    setGuardandoConfig(true);
    try {
      const respuesta = await guardarConfiguracionPlataforma({
        binancePayId: binancePayId.trim() || '58970158',
        nombreReceptorPay: nombreReceptorPay.trim(),
        instruccionesPago: instruccionesPago.trim(),
        montoMensualUsdt: Number(montoMensualUsdt),
        diasPruebaGratuita: parseInt(diasPruebaGratuita, 10),
        apiKeyBinance: apiKeyBinance.trim(),
        secretKeyBinance: secretKeyBinance.trim()
      });

      if (respuesta?.configuracion) {
        setConfigActual(respuesta.configuracion);
      }
      setApiKeyBinance('');
      setSecretKeyBinance('');
      setMensajeConfigOk(
        respuesta?.mensaje || 'Configuración guardada y llaves cifradas correctamente.'
      );
    } catch (error) {
      setMensajeConfigError(
        error?.response?.data?.mensaje || 'Error al guardar la configuración global.'
      );
    } finally {
      setGuardandoConfig(false);
    }
  };

  const manejarAccionEmpresa = async (empresaId, accion, extras = {}) => {
    setProcesandoEmpresaId(empresaId);
    setMensajeAccionEmpresa('');
    try {
      const respuesta = await actualizarSuscripcionEmpresa(empresaId, {
        accion,
        ...extras
      });
      setMensajeAccionEmpresa(respuesta?.mensaje || 'Empresa actualizada correctamente.');
      await cargarPanel();
      return true;
    } catch (error) {
      setMensajeAccionEmpresa(
        error?.response?.data?.mensaje || 'No se pudo actualizar la suscripción.'
      );
      return false;
    } finally {
      setProcesandoEmpresaId('');
    }
  };

  const manejarConfirmarAbonoManual = async (evento) => {
    evento.preventDefault();
    setErrorAbonoManual('');
    const montoNum = Number(String(montoAbonoManual).replace(',', '.'));
    if (!Number.isFinite(montoNum) || montoNum <= 0) {
      setErrorAbonoManual('Ingresa un monto válido mayor a 0 USDT (ej. 2.50, 5 o 15).');
      return;
    }

    const exito = await manejarAccionEmpresa(empresaAbonoModal.id, 'abonar_saldo', {
      montoUsdt: montoNum
    });
    if (exito) {
      setEmpresaAbonoModal(null);
      setMontoAbonoManual('');
    }
  };

  const empresasFiltradas = empresas
    .filter((emp) => emp.rol !== 'superadmin')
    .filter((emp) => {
      if (filtroEstadoEmpresa !== 'TODAS' && emp.estadoSuscripcion !== filtroEstadoEmpresa) {
        return false;
      }
      if (busquedaEmpresa.trim()) {
        const termino = busquedaEmpresa.trim().toLowerCase();
        return (
          emp.nombreEmpresa?.toLowerCase().includes(termino) ||
          emp.correo?.toLowerCase().includes(termino)
        );
      }
      return true;
    });

  const insigniaEstado = (estado) => {
    const mapa = {
      activa:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
      prueba:
        'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300',
      vencida:
        'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300',
      suspendida:
        'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'
    };
    return mapa[estado] || mapa.prueba;
  };

  return (
    <div className="space-y-5">
      {/* Encabezado Super Admin + botón actualizar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-amber-500/35 dark:bg-[#181a20] dark:shadow-none sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
            <Crown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white sm:text-xl">
              Empresas y Membresías (Super Admin)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Contabilidad proporcional en USDT, saldos a favor, abonos manuales y control de suscripciones.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={cargando}
          onClick={cargarPanel}
          className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 transition-colors hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar Panel</span>
        </button>
      </section>

      {/* Tarjetas de métricas globales */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Empresas</span>
            <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {metricas.totalEmpresas ?? 0}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>En Prueba</span>
            <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-amber-800 dark:text-amber-400">
            {metricas.enPrueba ?? 0}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Activas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-400">
            {metricas.activas ?? 0}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Vencidas</span>
            <AlertTriangle className="h-4 w-4 text-rose-700 dark:text-rose-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-black text-rose-700 dark:text-rose-400">
            {metricas.vencidas ?? 0}
          </p>
        </article>

        <article className="col-span-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm dark:border-amber-500/40 dark:bg-amber-500/10 dark:shadow-none lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-bold text-amber-900 dark:text-amber-300">
            <span>Total Recaudado</span>
            <DollarSign className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-xl font-black text-slate-900 dark:text-white">
            {formatearMonto(metricas.totalUsdtRecaudado ?? 0, 'USDT')}
          </p>
        </article>
      </section>

      {errorCarga && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-rose-300 bg-rose-100 p-4 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200 sm:text-sm"
        >
          {errorCarga}
        </div>
      )}

      {/* Pestañas internas */}
      <nav
        aria-label="Secciones del panel de administración"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none"
      >
        {PESTANAS_ADMIN.map((pestana) => {
          const Icono = pestana.icono;
          const activa = pestanaAdmin === pestana.id;
          return (
            <button
              key={pestana.id}
              type="button"
              onClick={() => setPestanaAdmin(pestana.id)}
              className={`flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-4 sm:text-sm ${
                activa
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate md:hidden">{pestana.corta}</span>
              <span className="hidden truncate md:inline">{pestana.etiqueta}</span>
            </button>
          );
        })}
      </nav>

      {cargando ? (
        <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-600 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Cargando datos del Panel de Administración...</span>
        </div>
      ) : (
        <>
          {/* PESTAÑA 1 (POR DEFECTO): EMPRESAS REGISTRADAS CON CONTABILIDAD USDT */}
          {pestanaAdmin === 'empresas' && (
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
              {/* Buscador y filtro */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="admin-buscar-empresa" className="sr-only">
                    Buscar empresa por nombre o correo
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-buscar-empresa"
                      type="text"
                      value={busquedaEmpresa}
                      onChange={(e) => setBusquedaEmpresa(e.target.value)}
                      placeholder="Buscar por nombre de empresa o correo..."
                      className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-filtro-estado" className="sr-only">
                    Filtrar por estado de suscripción
                  </label>
                  <select
                    id="admin-filtro-estado"
                    value={filtroEstadoEmpresa}
                    onChange={(e) => setFiltroEstadoEmpresa(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="TODAS">Todas</option>
                    <option value="prueba">Prueba</option>
                    <option value="activa">Activas</option>
                    <option value="vencida">Vencidas</option>
                    <option value="suspendida">Suspendidas</option>
                  </select>
                </div>
              </div>

              {mensajeAccionEmpresa && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-emerald-300 bg-emerald-100 p-3 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                >
                  {mensajeAccionEmpresa}
                </div>
              )}

              {empresasFiltradas.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-600 dark:text-slate-400">
                  No se encontraron empresas con estos filtros.
                </p>
              ) : (
                <>
                  {/* Tarjetas móviles */}
                  <div className="space-y-3 md:hidden">
                    {empresasFiltradas.map((emp) => {
                      const ocupada = procesandoEmpresaId === emp.id;
                      const estaSuspendida = emp.estadoSuscripcion === 'suspendida';
                      const tieneAbonoIncompleto = Number(emp.saldoAcumuladoUsdt || 0) > 0;
                      return (
                        <article
                          key={emp.id}
                          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                {emp.nombreEmpresa}
                              </h4>
                              <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                                {emp.correo}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${insigniaEstado(emp.estadoSuscripcion)}`}
                            >
                              {emp.estadoSuscripcion}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#181a20]">
                            <div>
                              <span className="text-[11px] text-slate-500">Saldo a favor</span>
                              <p
                                className={`font-extrabold ${
                                  tieneAbonoIncompleto
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {formatearDolar(emp.saldoAcumuladoUsdt)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-500">Total pagado</span>
                              <p className="font-extrabold text-slate-900 dark:text-slate-100">
                                {formatearDolar(emp.totalPagadoHistoricoUsdt)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-500">Días vigentes</span>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {emp.diasVigentes ?? 0} día(s)
                              </p>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-500">Pendiente mes</span>
                              <p
                                className={`font-bold ${
                                  tieneAbonoIncompleto
                                    ? 'text-amber-800 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                {tieneAbonoIncompleto
                                  ? formatearDolar(emp.montoFaltanteUsdt)
                                  : '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={ocupada}
                              onClick={() => {
                                setEmpresaAbonoModal(emp);
                                setMontoAbonoManual('');
                                setErrorAbonoManual('');
                              }}
                              className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Registrar Abono USDT</span>
                            </button>

                            <button
                              type="button"
                              disabled={ocupada}
                              onClick={() => manejarAccionEmpresa(emp.id, 'extender_30_dias')}
                              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-400 px-3 text-xs font-bold text-slate-950 hover:bg-amber-500 disabled:opacity-50"
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>+30d</span>
                            </button>

                            <button
                              type="button"
                              disabled={ocupada}
                              onClick={() =>
                                manejarAccionEmpresa(
                                  emp.id,
                                  estaSuspendida ? 'activar' : 'suspender'
                                )
                              }
                              className={`inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1 rounded-lg border px-3 text-xs font-bold disabled:opacity-50 ${
                                estaSuspendida
                                  ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  : 'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                              }`}
                            >
                              {estaSuspendida ? (
                                <>
                                  <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Activar</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Suspender</span>
                                </>
                              )}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Tabla escritorio */}
                  <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 md:block">
                    <table className="w-full border-collapse text-left text-xs lg:text-sm">
                      <thead className="bg-slate-100 dark:bg-slate-900/80">
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-400">
                          <th className="px-3 py-3 font-semibold">Empresa / Correo</th>
                          <th className="px-3 py-3 font-semibold">Vigencia</th>
                          <th className="px-3 py-3 font-semibold">Saldo / Pendiente</th>
                          <th className="px-3 py-3 font-semibold text-right">Histórico</th>
                          <th className="px-3 py-3 font-semibold text-center">Estado</th>
                          <th className="px-3 py-3 font-semibold text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {empresasFiltradas.map((emp) => {
                          const ocupada = procesandoEmpresaId === emp.id;
                          const estaSuspendida = emp.estadoSuscripcion === 'suspendida';
                          const tieneAbonoIncompleto = Number(emp.saldoAcumuladoUsdt || 0) > 0;
                          return (
                            <tr
                              key={emp.id}
                              className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            >
                              <td className="px-3 py-3">
                                <p className="font-bold text-slate-900 dark:text-white">
                                  {emp.nombreEmpresa}
                                </p>
                                <p className="text-xs text-slate-600 dark:text-slate-400">
                                  {emp.correo} · {emp.cantidadAuditorias ?? 0} auditorías
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs">
                                <p className="font-bold text-slate-900 dark:text-slate-100">
                                  {emp.diasVigentes ?? 0} día(s)
                                </p>
                                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                                  {formatearFechaHora(emp.fechaVencimientoSuscripcion)}
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs">
                                <p
                                  className={`font-extrabold ${
                                    tieneAbonoIncompleto
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  Favor: {formatearDolar(emp.saldoAcumuladoUsdt)}
                                </p>
                                {tieneAbonoIncompleto && (
                                  <p className="text-[11px] font-bold text-amber-800 dark:text-amber-400">
                                    Falta: {formatearDolar(emp.montoFaltanteUsdt)}
                                  </p>
                                )}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-right font-bold text-slate-900 dark:text-white">
                                {formatearDolar(emp.totalPagadoHistoricoUsdt)}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <span
                                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${insigniaEstado(emp.estadoSuscripcion)}`}
                                >
                                  {emp.estadoSuscripcion}
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={ocupada}
                                    onClick={() => {
                                      setEmpresaAbonoModal(emp);
                                      setMontoAbonoManual('');
                                      setErrorAbonoManual('');
                                    }}
                                    className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Abonar USDT</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={ocupada}
                                    onClick={() => manejarAccionEmpresa(emp.id, 'extender_30_dias')}
                                    className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-2.5 text-xs font-bold text-slate-950 hover:bg-amber-500 disabled:opacity-50"
                                  >
                                    <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>+30d</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={ocupada}
                                    onClick={() =>
                                      manejarAccionEmpresa(
                                        emp.id,
                                        estaSuspendida ? 'activar' : 'suspender'
                                      )
                                    }
                                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-bold disabled:opacity-50 ${
                                      estaSuspendida
                                        ? 'border-emerald-300 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                                        : 'border-rose-300 bg-rose-100 text-rose-800 hover:bg-rose-200 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                                    }`}
                                  >
                                    {estaSuspendida ? 'Activar' : 'Suspender'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}

          {/* PESTAÑA 2: CONFIGURACIÓN DE COBROS Y TARIFAS */}
          {pestanaAdmin === 'configuracion' && (
            <div className="space-y-5">
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-2xl border border-rose-300 bg-amber-50 p-4 text-xs leading-relaxed text-slate-900 dark:border-rose-500/40 dark:bg-amber-500/10 dark:text-slate-100 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert
                    className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <p className="min-w-0">
                    <strong>Seguridad de tus llaves de cobro:</strong> Usa una API Key de Binance con{' '}
                    <strong>únicamente permiso de Lectura (Enable Reading)</strong> y restringida a la IP fija de nuestro servidor:{' '}
                    <code className="rounded bg-amber-200/80 px-1.5 py-0.5 font-mono font-bold text-slate-950 dark:bg-amber-500/25 dark:text-amber-200">
                      {IP_SERVIDOR_CONFIANZA}
                    </code>
                    . Las claves se guardan cifradas con <strong>AES-256-GCM</strong>.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={copiarIp}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100"
                >
                  {ipCopiada ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      <span>IP Copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copiar IP {IP_SERVIDOR_CONFIANZA}</span>
                    </>
                  )}
                </button>
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                      Datos de Cobro por Binance Pay y Tarifa Mensual
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Llaves de respaldo globales:{' '}
                      {configActual?.llavesConfiguradas ? (
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          Configuradas ({configActual.apiKeyEnmascarada || '••••••••'})
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-600 dark:text-slate-400">
                          Se usan prioritariamente las llaves de tu pestaña &ldquo;Configurar APIs&rdquo;
                        </span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setMostrarLlaves((previo) => !previo)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    {mostrarLlaves ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ocultar llaves</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mostrar llaves</span>
                      </>
                    )}
                  </button>
                </div>

                <form onSubmit={manejarGuardarConfiguracion} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="admin-pay-id"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Tu Binance Pay ID (visible a las empresas)
                      </label>
                      <input
                        id="admin-pay-id"
                        type="text"
                        autoComplete="off"
                        value={binancePayId}
                        onChange={(e) => setBinancePayId(e.target.value)}
                        placeholder="58970158"
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-nombre-receptor"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Nombre del Receptor en Binance Pay
                      </label>
                      <input
                        id="admin-nombre-receptor"
                        type="text"
                        autoComplete="off"
                        value={nombreReceptorPay}
                        onChange={(e) => setNombreReceptorPay(e.target.value)}
                        placeholder="Ej: Auditoría Binance IA"
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-monto-mensual"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Tarifa Mensual (USDT por cada 30 días)
                      </label>
                      <input
                        id="admin-monto-mensual"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={montoMensualUsdt}
                        onChange={(e) => setMontoMensualUsdt(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-dias-prueba"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Días de Prueba Gratuita para Nuevas Empresas
                      </label>
                      <input
                        id="admin-dias-prueba"
                        type="number"
                        min="0"
                        step="1"
                        value={diasPruebaGratuita}
                        onChange={(e) => setDiasPruebaGratuita(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-instrucciones"
                      className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                    >
                      Instrucciones de Pago mostradas en el Modal de Membresía
                    </label>
                    <textarea
                      id="admin-instrucciones"
                      rows={2}
                      value={instruccionesPago}
                      onChange={(e) => setInstruccionesPago(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 dark:border-slate-800 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="admin-api-key"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        API Key de Binance de respaldo (opcional)
                      </label>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                          aria-hidden="true"
                        />
                        <input
                          id="admin-api-key"
                          type={mostrarLlaves ? 'text' : 'password'}
                          autoComplete="off"
                          value={apiKeyBinance}
                          onChange={(e) => setApiKeyBinance(e.target.value)}
                          placeholder="Déjalo vacío para usar tus llaves de Configurar APIs"
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-secret-key"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Secret Key de Binance de respaldo (opcional)
                      </label>
                      <div className="relative">
                        <Lock
                          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                          aria-hidden="true"
                        />
                        <input
                          id="admin-secret-key"
                          type={mostrarLlaves ? 'text' : 'password'}
                          autoComplete="off"
                          value={secretKeyBinance}
                          onChange={(e) => setSecretKeyBinance(e.target.value)}
                          placeholder="Secret Key de respaldo"
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {mensajeConfigError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="rounded-xl border border-rose-300 bg-rose-100 p-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
                    >
                      {mensajeConfigError}
                    </div>
                  )}

                  {mensajeConfigOk && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-xl border border-emerald-300 bg-emerald-100 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
                    >
                      {mensajeConfigOk}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={guardandoConfig}
                    className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 disabled:opacity-60 sm:w-auto"
                  >
                    {guardandoConfig ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Guardando configuración...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>Guardar Configuración</span>
                      </>
                    )}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* PESTAÑA 3: PAGOS RECIBIDOS (RESUMEN CONTABLE) */}
          {pestanaAdmin === 'pagos' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  Movimientos Contables Recibidos (USDT)
                </h3>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {pagosSuscripcion.length} movimiento{pagosSuscripcion.length === 1 ? '' : 's'}
                </span>
              </div>

              {pagosSuscripcion.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-600 dark:text-slate-400">
                  Aún no se han recibido pagos ni abonos de suscripción.
                </p>
              ) : (
                <div className="space-y-3">
                  {pagosSuscripcion.map((pago) => {
                    const esParcial =
                      pago.tipoMovimiento === 'abono_parcial' ||
                      Number(pago.mesesActivados ?? 0) === 0;
                    const meses = Number(pago.mesesActivados ?? (pago.diasAgregados ? Math.round(pago.diasAgregados / 30) : 0));
                    const dias = Number(pago.diasAgregados ?? 0);

                    return (
                      <article
                        key={pago._id}
                        className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {pago.empresaId?.nombreEmpresa || 'Empresa'}{' '}
                            <span className="font-normal text-slate-600 dark:text-slate-400">
                              ({pago.empresaId?.correo || ''})
                            </span>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-amber-800 break-all dark:text-amber-400">
                            ID: {pago.idTransaccionBinance}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                            {formatearFechaHora(pago.fechaTransaccion || pago.fechaRegistro)} · Saldo a favor:{' '}
                            <strong>{formatearDolar(pago.saldoRestanteUsdt)}</strong> · Faltante:{' '}
                            <strong>{formatearDolar(pago.montoFaltanteUsdt)}</strong>
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                          <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                            {formatearDolar(pago.montoUsdt)}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              esParcial
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                            }`}
                          >
                            {esParcial
                              ? 'Abono parcial (0 meses)'
                              : `+${meses} ${meses === 1 ? 'mes' : 'meses'} (${dias} días)`}
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Modal rápido: Registrar Abono Manual en USDT */}
      {empresaAbonoModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-abono-manual"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEmpresaAbonoModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-100">
            <button
              type="button"
              onClick={() => setEmpresaAbonoModal(null)}
              aria-label="Cerrar ventana de abono manual"
              className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <h3
              id="titulo-modal-abono-manual"
              className="pr-8 text-base font-extrabold text-slate-900 dark:text-white"
            >
              Registrar Abono Manual en USDT
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Cliente: <strong className="text-slate-900 dark:text-white">{empresaAbonoModal.nombreEmpresa}</strong> · Saldo actual a favor:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {formatearDolar(empresaAbonoModal.saldoAcumuladoUsdt)}
              </strong>
            </p>

            <form onSubmit={manejarConfirmarAbonoManual} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="input-monto-abono-manual"
                  className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                >
                  Monto a abonar (USDT)
                </label>
                <input
                  id="input-monto-abono-manual"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={montoAbonoManual}
                  onChange={(e) => setMontoAbonoManual(e.target.value)}
                  placeholder="Ej: 2.50, 5.00 o 15.00"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                  Se aplicará la regla proporcional exacta: cada ${Number(empresaAbonoModal.costoMensualUsdt || 5).toFixed(2)} USDT activa 1 mes (30 días) y cualquier sobrante se acumula como saldo a favor.
                </p>
              </div>

              {errorAbonoManual && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-100 p-2.5 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
                >
                  {errorAbonoManual}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEmpresaAbonoModal(null)}
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-4 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={procesandoEmpresaId === empresaAbonoModal.id}
                  className="min-h-[44px] flex-1 cursor-pointer rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 hover:bg-amber-500 disabled:opacity-60"
                >
                  Acreditar Abono
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
