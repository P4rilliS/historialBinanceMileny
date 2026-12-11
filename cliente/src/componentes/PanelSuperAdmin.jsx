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
  Lock
} from 'lucide-react';
import {
  obtenerPanelSuperAdmin,
  guardarConfiguracionPlataforma,
  actualizarSuscripcionEmpresa
} from '../servicios/apiPagos.js';
import { formatearFechaHora, formatearMonto } from '../utilidades/formato.js';

const IP_SERVIDOR_CONFIANZA = '5.222.94.239';

const PESTANAS_ADMIN = [
  { id: 'configuracion', etiqueta: 'Configuración de Cobros y Mis APIs', corta: 'Cobros y APIs', icono: Settings },
  { id: 'empresas', etiqueta: 'Empresas Registradas', corta: 'Empresas', icono: Building2 },
  { id: 'pagos', etiqueta: 'Pagos Recibidos (USDT)', corta: 'Pagos USDT', icono: Receipt }
];

export default function PanelSuperAdmin() {
  const [pestanaAdmin, setPestanaAdmin] = useState('configuracion');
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
  const [binancePayId, setBinancePayId] = useState('');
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

  // Filtros pestaña Empresas
  const [busquedaEmpresa, setBusquedaEmpresa] = useState('');
  const [filtroEstadoEmpresa, setFiltroEstadoEmpresa] = useState('TODAS');
  const [procesandoEmpresaId, setProcesandoEmpresaId] = useState('');
  const [mensajeAccionEmpresa, setMensajeAccionEmpresa] = useState('');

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
        setBinancePayId(datos.configuracion.binancePayId || '');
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
        binancePayId: binancePayId.trim(),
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

  const manejarAccionEmpresa = async (empresaId, accion) => {
    setProcesandoEmpresaId(empresaId);
    setMensajeAccionEmpresa('');
    try {
      const respuesta = await actualizarSuscripcionEmpresa(empresaId, { accion });
      setMensajeAccionEmpresa(respuesta?.mensaje || 'Empresa actualizada correctamente.');
      await cargarPanel();
    } catch (error) {
      setMensajeAccionEmpresa(
        error?.response?.data?.mensaje || 'No se pudo actualizar la suscripción.'
      );
    } finally {
      setProcesandoEmpresaId('');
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
              Panel de Super Administrador
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Control global de cobros por Binance Pay, empresas registradas y suscripciones activas.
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
            <span>Recaudado</span>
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

      {/* Pestañas internas del Panel Super Admin */}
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
          {/* PESTAÑA 1: CONFIGURACIÓN DE COBROS Y MIS APIS */}
          {pestanaAdmin === 'configuracion' && (
            <div className="space-y-5">
              {/* Alerta de seguridad + IP del servidor */}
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
                      Datos de Cobro por Binance Pay y Credenciales Maestras
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Estado actual de llaves:{' '}
                      {configActual?.llavesConfiguradas ? (
                        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          Configuradas ({configActual.apiKeyEnmascarada || '••••••••'})
                        </span>
                      ) : (
                        <span className="font-bold text-amber-800 dark:text-amber-400">
                          Pendientes de configurar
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
                        placeholder="Ej: 123456789"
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
                        Monto Mensual (USDT)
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
                        Tu API Key de Binance (Solo Lectura)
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
                          placeholder={
                            configActual?.llavesConfiguradas
                              ? `Actual: ${configActual.apiKeyEnmascarada} — deja vacío para conservar`
                              : 'Pega aquí tu API Key de Binance'
                          }
                          className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-secret-key"
                        className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                      >
                        Tu Secret Key de Binance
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
                          placeholder="Pega aquí tu Secret Key de Binance"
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
                        <span>Guardar Configuración de Plataforma</span>
                      </>
                    )}
                  </button>
                </form>
              </section>
            </div>
          )}

          {/* PESTAÑA 2: EMPRESAS REGISTRADAS */}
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
                      return (
                        <article
                          key={emp.id}
                          className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900"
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

                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-[11px] text-slate-500">Vencimiento</span>
                              <p className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatearFechaHora(emp.fechaVencimientoSuscripcion)}
                              </p>
                            </div>
                            <div>
                              <span className="text-[11px] text-slate-500">Auditorías</span>
                              <p className="font-bold text-amber-800 dark:text-amber-400">
                                {emp.cantidadAuditorias ?? 0}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              disabled={ocupada}
                              onClick={() => manejarAccionEmpresa(emp.id, 'extender_30_dias')}
                              className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-amber-400 px-3 text-xs font-bold text-slate-950 hover:bg-amber-500 disabled:opacity-50"
                            >
                              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>+30 días</span>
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
                              className={`inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border px-3 text-xs font-bold disabled:opacity-50 ${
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
                          <th className="px-3 py-3 font-semibold">Registro</th>
                          <th className="px-3 py-3 font-semibold">Vencimiento</th>
                          <th className="px-3 py-3 font-semibold text-center">Auditorías</th>
                          <th className="px-3 py-3 font-semibold text-center">Estado</th>
                          <th className="px-3 py-3 font-semibold text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {empresasFiltradas.map((emp) => {
                          const ocupada = procesandoEmpresaId === emp.id;
                          const estaSuspendida = emp.estadoSuscripcion === 'suspendida';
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
                                  {emp.correo}
                                </p>
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                                {formatearFechaHora(emp.fechaRegistro)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {formatearFechaHora(emp.fechaVencimientoSuscripcion)}
                              </td>
                              <td className="px-3 py-3 text-center font-bold text-amber-800 dark:text-amber-400">
                                {emp.cantidadAuditorias ?? 0}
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
                                    onClick={() => manejarAccionEmpresa(emp.id, 'extender_30_dias')}
                                    className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-2.5 text-xs font-bold text-slate-950 hover:bg-amber-500 disabled:opacity-50"
                                  >
                                    <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>+30 días</span>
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

          {/* PESTAÑA 3: PAGOS RECIBIDOS (USDT) */}
          {pestanaAdmin === 'pagos' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  Historial de Mensualidades Confirmadas por Binance Pay
                </h3>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {pagosSuscripcion.length} pago{pagosSuscripcion.length === 1 ? '' : 's'}
                </span>
              </div>

              {pagosSuscripcion.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-600 dark:text-slate-400">
                  Aún no se han recibido pagos de suscripción.
                </p>
              ) : (
                <>
                  {/* Tarjetas móviles */}
                  <div className="space-y-3 md:hidden">
                    {pagosSuscripcion.map((pago) => (
                      <article
                        key={pago._id}
                        className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {pago.empresaId?.nombreEmpresa || 'Empresa'}
                          </span>
                          <span className="text-sm font-black text-emerald-700 dark:text-emerald-400">
                            {formatearMonto(pago.montoUsdt, pago.moneda)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {pago.empresaId?.correo || ''}
                        </p>
                        <p className="font-mono text-xs font-semibold text-amber-800 break-all dark:text-amber-400">
                          ID: {pago.idTransaccionBinance}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                          <span>+{pago.diasAgregados ?? 30} días</span>
                          <span>{formatearFechaHora(pago.fechaTransaccion || pago.fechaRegistro)}</span>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Tabla escritorio */}
                  <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 md:block">
                    <table className="w-full border-collapse text-left text-xs lg:text-sm">
                      <thead className="bg-slate-100 dark:bg-slate-900/80">
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-400">
                          <th className="px-3 py-3 font-semibold">Fecha</th>
                          <th className="px-3 py-3 font-semibold">Empresa</th>
                          <th className="px-3 py-3 font-semibold">ID Transacción Binance Pay</th>
                          <th className="px-3 py-3 font-semibold text-right">Monto</th>
                          <th className="px-3 py-3 font-semibold text-center">Días</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {pagosSuscripcion.map((pago) => (
                          <tr
                            key={pago._id}
                            className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600 dark:text-slate-300">
                              {formatearFechaHora(pago.fechaTransaccion || pago.fechaRegistro)}
                            </td>
                            <td className="px-3 py-3">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {pago.empresaId?.nombreEmpresa || 'Empresa'}
                              </p>
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                {pago.empresaId?.correo || ''}
                              </p>
                            </td>
                            <td className="max-w-[260px] px-3 py-3 font-mono text-xs font-semibold text-amber-800 break-all dark:text-amber-400">
                              {pago.idTransaccionBinance}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-right font-black text-emerald-700 dark:text-emerald-400">
                              {formatearMonto(pago.montoUsdt, pago.moneda)}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                                +{pago.diasAgregados ?? 30} días
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
