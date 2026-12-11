import { useEffect, useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Sparkles,
  Lock,
  Copy,
  Check,
  BookOpen,
  CreditCard
} from 'lucide-react';
import {
  guardarClavesApiEmpresa,
  obtenerEstadoSuscripcion,
  guardarConfiguracionPlataforma
} from '../servicios/apiPagos.js';
import { usarSesion } from '../contexto/ContextoSesion.jsx';

const IP_SERVIDOR_CONFIANZA = '5.222.94.239';
const BINANCE_PAY_ID_POR_DEFECTO = '58970158';

export default function ConfiguracionApis() {
  const { empresa, actualizarEmpresa } = usarSesion();
  const esSuperAdmin = empresa?.rol === 'superadmin';

  const [claveApiBinance, setClaveApiBinance] = useState('');
  const [secretoApiBinance, setSecretoApiBinance] = useState('');
  const [claveApiGemini, setClaveApiGemini] = useState('');
  const [binancePayIdAdmin, setBinancePayIdAdmin] = useState(BINANCE_PAY_ID_POR_DEFECTO);
  const [mostrarClaves, setMostrarClaves] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [mensajeError, setMensajeError] = useState('');
  const [ipCopiada, setIpCopiada] = useState(false);

  useEffect(() => {
    if (!esSuperAdmin) return undefined;
    let activo = true;

    const cargarPayIdAdmin = async () => {
      try {
        const estado = await obtenerEstadoSuscripcion();
        if (activo && estado?.datosPago?.binancePayId) {
          setBinancePayIdAdmin(estado.datosPago.binancePayId);
        }
      } catch {
        // Mantiene 58970158 por defecto
      }
    };

    cargarPayIdAdmin();
    return () => {
      activo = false;
    };
  }, [esSuperAdmin]);

  const copiarIpServidor = async () => {
    try {
      await navigator.clipboard.writeText(IP_SERVIDOR_CONFIANZA);
      setIpCopiada(true);
      setTimeout(() => setIpCopiada(false), 2200);
    } catch {
      // Silencioso si el navegador restringe el portapapeles
    }
  };

  const manejarGuardar = async (evento) => {
    evento.preventDefault();
    setMensajeExito('');
    setMensajeError('');

    const envioAlgunoBinance = Boolean(claveApiBinance.trim() || secretoApiBinance.trim());

    if (envioAlgunoBinance && (!claveApiBinance.trim() || !secretoApiBinance.trim())) {
      setMensajeError(
        'Para configurar o reemplazar Binance debes completar tanto la API Key como la Secret Key.'
      );
      return;
    }

    if (!envioAlgunoBinance && !claveApiGemini.trim() && !esSuperAdmin) {
      setMensajeError('Ingresa al menos una credencial nueva para guardar cambios.');
      return;
    }

    setGuardando(true);
    try {
      if (envioAlgunoBinance || claveApiGemini.trim()) {
        const respuesta = await guardarClavesApiEmpresa({
          claveApiBinance: claveApiBinance.trim(),
          secretoApiBinance: secretoApiBinance.trim(),
          claveApiGemini: claveApiGemini.trim()
        });

        if (respuesta?.empresa) {
          actualizarEmpresa(respuesta.empresa);
        }
      }

      if (esSuperAdmin) {
        await guardarConfiguracionPlataforma({
          binancePayId: binancePayIdAdmin.trim() || BINANCE_PAY_ID_POR_DEFECTO,
          apiKeyBinance: claveApiBinance.trim(),
          secretKeyBinance: secretoApiBinance.trim()
        });
      }

      // Limpia inmediatamente las claves en texto plano de la memoria del navegador
      setClaveApiBinance('');
      setSecretoApiBinance('');
      setClaveApiGemini('');
      setMensajeExito(
        esSuperAdmin
          ? 'Credenciales de Binance y Binance Pay ID cifrados y guardados correctamente.'
          : 'Credenciales cifradas y guardadas correctamente.'
      );
    } catch (error) {
      setMensajeError(
        error?.response?.data?.mensaje ||
          'No se pudieron guardar las claves. Verifica la conexión con el servidor.'
      );
    } finally {
      setGuardando(false);
    }
  };

  const manejarUsarGeminiRespaldo = async () => {
    setMensajeExito('');
    setMensajeError('');
    setGuardando(true);

    try {
      const respuesta = await guardarClavesApiEmpresa({
        eliminarGeminiPersonalizado: true
      });
      if (respuesta?.empresa) {
        actualizarEmpresa(respuesta.empresa);
      }
      setMensajeExito('Se restauró la clave de Inteligencia Artificial de respaldo de la plataforma.');
    } catch (error) {
      setMensajeError(
        error?.response?.data?.mensaje ||
          'No se pudo actualizar la configuración de Inteligencia Artificial.'
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Encabezado y estado actual de credenciales */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100 sm:text-xl">
              Configuración de Claves API
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Tus credenciales se cifran en el servidor con{' '}
              <strong className="text-slate-900 dark:text-slate-100">AES-256-GCM</strong> antes de guardarse en la Base de Datos y jamás vuelven a enviarse al navegador.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <Lock className="h-3.5 w-3.5 text-amber-800 dark:text-amber-400" aria-hidden="true" />
            <span>Bóveda Cifrada</span>
          </div>
        </div>

        {/* Insignias de estado */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* Estado Binance */}
          <div
            className={`rounded-xl border p-4 transition-colors duration-300 ${
              empresa?.binanceConfigurado
                ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10'
                : 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                API de Binance
              </span>
              {empresa?.binanceConfigurado ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Activa
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Pendiente
                </span>
              )}
            </div>

            <p className="mt-2 font-mono text-sm font-bold text-slate-900 break-all dark:text-slate-100">
              {empresa?.binanceConfigurado
                ? empresa.ultimosDigitosBinance || '••••••••••••'
                : 'Sin credenciales registradas'}
            </p>
            <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
              {empresa?.binanceConfigurado
                ? 'Las llaves completas permanecen cifradas en servidor. Ingresa nuevas abajo solo si deseas rotarlas.'
                : 'Obligatoria para consultar Binance Pay y depósitos reales de tu cuenta.'}
            </p>
          </div>

          {/* Estado Inteligencia Artificial */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                API de Inteligencia Artificial
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  empresa?.geminiPersonalizado
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {empresa?.geminiPersonalizado ? 'Clave Propia' : 'Respaldo Plataforma'}
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-700 dark:text-slate-300">
              {empresa?.geminiPersonalizado
                ? 'Esta empresa utiliza su propia API Key de Inteligencia Artificial cifrada para la lectura visual de comprobantes.'
                : 'Opcional. Si la dejas vacía, se utilizará automáticamente la clave de Inteligencia Artificial de respaldo del sistema.'}
            </p>

            {empresa?.geminiPersonalizado && (
              <button
                type="button"
                disabled={guardando}
                onClick={manejarUsarGeminiRespaldo}
                className="mt-2.5 min-h-[34px] cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-800 hover:border-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:border-amber-500/60"
              >
                Volver a usar clave de respaldo
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Alerta Destacada de Seguridad */}
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-gradient-to-r from-amber-50 via-rose-50/70 to-amber-50 p-4 text-xs leading-relaxed text-slate-900 shadow-sm transition-colors duration-300 dark:border-rose-500/40 dark:from-amber-500/10 dark:via-rose-500/10 dark:to-amber-500/10 dark:text-slate-100 dark:shadow-none sm:p-5 sm:text-sm"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="min-w-0 break-words">
          <strong className="text-rose-800 dark:text-rose-300">Protege tus credenciales:</strong>{' '}
          Nunca compartas tu API Key ni tu Secret Key con ninguna persona, supuesto soporte técnico o tercero. Nuestro sistema solo requiere permisos de lectura (no puede realizar retiros ni operar tus fondos) y guarda tus llaves cifradas mediante estándar{' '}
          <strong>AES-256-GCM</strong>.
        </p>
      </div>

      {/* Formulario seguro + Recordatorio de permiso Solo Lectura */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
              {empresa?.binanceConfigurado
                ? 'Actualizar o Rotar Credenciales'
                : 'Registrar Credenciales de la Empresa'}
            </h3>
            <button
              type="button"
              onClick={() => setMostrarClaves((previo) => !previo)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            >
              {mostrarClaves ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ocultar</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mostrar</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={manejarGuardar} className="space-y-4">
            {esSuperAdmin && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-3.5 dark:border-amber-500/35 dark:bg-amber-500/10">
                <label
                  htmlFor="config-pay-id-superadmin"
                  className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold text-amber-950 dark:text-amber-300"
                >
                  <span>Binance Pay ID para Cobro de Suscripciones</span>
                  <span className="font-normal text-amber-800 dark:text-amber-400">
                    Visible a los clientes
                  </span>
                </label>
                <div className="relative">
                  <CreditCard
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                    aria-hidden="true"
                  />
                  <input
                    id="config-pay-id-superadmin"
                    type="text"
                    autoComplete="off"
                    value={binancePayIdAdmin}
                    onChange={(e) => setBinancePayIdAdmin(e.target.value)}
                    disabled={guardando}
                    placeholder="58970158"
                    className="min-h-[44px] w-full rounded-xl border border-amber-300 bg-white py-2.5 pl-9 pr-3.5 font-mono text-sm font-bold text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-amber-500/40 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                  Tus llaves de Binance guardadas abajo se utilizan automáticamente para confirmar los pagos de 5 USDT que recibas en este Pay ID.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="config-api-binance"
                className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                API Key de Binance {empresa?.binanceConfigurado ? '(opcional si no rotas)' : '*'}
              </label>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
                <input
                  id="config-api-binance"
                  type={mostrarClaves ? 'text' : 'password'}
                  autoComplete="off"
                  value={claveApiBinance}
                  onChange={(e) => setClaveApiBinance(e.target.value)}
                  disabled={guardando}
                  placeholder={
                    empresa?.binanceConfigurado
                      ? `Actual: ${empresa.ultimosDigitosBinance} — pega una nueva para reemplazar`
                      : 'Pega aquí tu API Key de Binance'
                  }
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="config-secreto-binance"
                className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                Secret Key de Binance {empresa?.binanceConfigurado ? '(opcional si no rotas)' : '*'}
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
                <input
                  id="config-secreto-binance"
                  type={mostrarClaves ? 'text' : 'password'}
                  autoComplete="off"
                  value={secretoApiBinance}
                  onChange={(e) => setSecretoApiBinance(e.target.value)}
                  disabled={guardando}
                  placeholder="Pega aquí tu Secret Key de Binance"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="config-api-gemini"
                className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>API Key de Inteligencia Artificial</span>
                <span className="font-normal text-slate-600 dark:text-slate-400">Opcional</span>
              </label>
              <div className="relative">
                <Sparkles
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="config-api-gemini"
                  type={mostrarClaves ? 'text' : 'password'}
                  autoComplete="off"
                  value={claveApiGemini}
                  onChange={(e) => setClaveApiGemini(e.target.value)}
                  disabled={guardando}
                  placeholder="Déjalo vacío para usar la clave de Inteligencia Artificial de la plataforma"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
            </div>

            {mensajeError && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-100 p-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
              >
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{mensajeError}</span>
              </div>
            )}

            {mensajeExito && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-100 p-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{mensajeExito}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={guardando}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-all hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Cifrando y guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Guardar Claves Cifradas</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Recordatorio de seguridad Binance Solo Lectura */}
        <aside className="min-w-0 space-y-4 rounded-2xl border border-amber-300 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-amber-500/35 dark:bg-[#181a20] dark:shadow-none sm:p-6 lg:col-span-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                Seguridad Obligatoria en Binance
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Al crear tu clave en <strong className="text-slate-900 dark:text-slate-100">Binance &gt; Gestión de API</strong>, habilita estrictamente el permiso de <strong className="text-slate-900 dark:text-slate-100">Solo Lectura</strong>.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <p className="mb-2 font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
              Activar únicamente
            </p>
            <ul className="space-y-1.5 text-slate-800 dark:text-slate-200">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  <strong>Habilitar Lectura (Enable Reading)</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Restringir acceso a la IP de confianza de nuestro servidor</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="mb-2 font-bold uppercase tracking-wider text-rose-800 dark:text-rose-400">
              Mantener siempre desactivados
            </p>
            <ul className="space-y-1.5 text-slate-800 dark:text-slate-200">
              <li className="flex items-start gap-2">
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span>Habilitar Retiros (Withdrawals)</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span>Trading Spot, Margen o Futuros</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span>Transferencias Internas o Escritura</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Guía Paso a Paso: ¿Cómo obtener tus llaves API en Binance? */}
      <section
        aria-labelledby="titulo-guia-llaves-binance"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6"
      >
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3
              id="titulo-guia-llaves-binance"
              className="text-base font-extrabold text-slate-900 dark:text-slate-100 sm:text-lg"
            >
              ¿Cómo obtener tus llaves API en Binance?
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              Sigue estos 5 pasos para vincular tu cuenta de forma segura en menos de 2 minutos.
            </p>
          </div>
        </div>

        <ol className="space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
          <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              1
            </span>
            <p className="min-w-0 pt-0.5">
              Inicia sesión en <strong className="text-slate-900 dark:text-white">Binance</strong>, entra al menú de tu perfil y selecciona{' '}
              <strong className="text-slate-900 dark:text-white">Gestión de API</strong> (<em>API Management</em>).
            </p>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              2
            </span>
            <p className="min-w-0 pt-0.5">
              Haz clic en <strong className="text-slate-900 dark:text-white">Crear API</strong>, elige la opción{' '}
              <strong className="text-slate-900 dark:text-white">Generada por el sistema</strong> y asígnale un nombre descriptivo (por ejemplo: <em>Auditoría de Pagos</em>).
            </p>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              3
            </span>
            <p className="min-w-0 pt-0.5">
              Copia inmediatamente la <strong className="text-slate-900 dark:text-white">API Key</strong> y la{' '}
              <strong className="text-slate-900 dark:text-white">Secret Key</strong> y pégalas en el formulario de arriba (por seguridad, Binance oculta la <em>Secret Key</em> una vez que cierras esa ventana).
            </p>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              4
            </span>
            <p className="min-w-0 pt-0.5">
              Edita los permisos de la llave y deja marcada{' '}
              <strong className="text-slate-900 dark:text-white">
                únicamente la casilla &ldquo;Habilitar lectura&rdquo;
              </strong>{' '}
              (<em>Enable Reading</em>). <strong className="text-rose-700 dark:text-rose-400">Nunca</strong> habilites permisos de retiro, trading spot, margen ni futuros.
            </p>
          </li>

          <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-slate-950">
              5
            </span>
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <p>
                En la sección de restricción de acceso, selecciona{' '}
                <strong className="text-slate-900 dark:text-white">
                  &ldquo;Restringir el acceso solo a IP de confianza&rdquo;
                </strong>
                , pega la IP de nuestro servidor y guarda los cambios en Binance:
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded-lg border border-amber-300 bg-amber-100 px-3 py-1.5 font-mono text-xs font-extrabold text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300 sm:text-sm">
                  {IP_SERVIDOR_CONFIANZA}
                </code>

                <button
                  type="button"
                  onClick={copiarIpServidor}
                  aria-label={`Copiar dirección IP del servidor ${IP_SERVIDOR_CONFIANZA}`}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 transition-colors hover:border-amber-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:border-amber-500/60"
                >
                  {ipCopiada ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-700 dark:text-emerald-400">IP Copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                      <span>Copiar IP</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </li>
        </ol>
      </section>
    </div>
  );
}
