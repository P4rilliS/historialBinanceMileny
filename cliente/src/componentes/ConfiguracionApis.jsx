import { useState } from 'react';
import {
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Sparkles,
  Lock
} from 'lucide-react';
import { guardarClavesApiEmpresa } from '../servicios/apiPagos.js';
import { usarSesion } from '../contexto/ContextoSesion.jsx';

export default function ConfiguracionApis() {
  const { empresa, actualizarEmpresa } = usarSesion();

  const [claveApiBinance, setClaveApiBinance] = useState('');
  const [secretoApiBinance, setSecretoApiBinance] = useState('');
  const [claveApiGemini, setClaveApiGemini] = useState('');
  const [mostrarClaves, setMostrarClaves] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState('');
  const [mensajeError, setMensajeError] = useState('');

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

    if (!envioAlgunoBinance && !claveApiGemini.trim()) {
      setMensajeError('Ingresa al menos una credencial nueva para guardar cambios.');
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await guardarClavesApiEmpresa({
        claveApiBinance: claveApiBinance.trim(),
        secretoApiBinance: secretoApiBinance.trim(),
        claveApiGemini: claveApiGemini.trim()
      });

      if (respuesta?.empresa) {
        actualizarEmpresa(respuesta.empresa);
      }

      // Limpia inmediatamente las claves en texto plano de la memoria del navegador
      setClaveApiBinance('');
      setSecretoApiBinance('');
      setClaveApiGemini('');
      setMensajeExito(
        respuesta?.mensaje || 'Credenciales cifradas y guardadas correctamente.'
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
      setMensajeExito('Se restauró la clave Gemini de respaldo de la plataforma.');
    } catch (error) {
      setMensajeError(
        error?.response?.data?.mensaje || 'No se pudo actualizar la configuración de Gemini.'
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
              <strong className="text-slate-900 dark:text-slate-100">AES-256-GCM</strong> antes de guardarse en MongoDB y jamás vuelven a enviarse al navegador.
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
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Activa
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Pendiente
                </span>
              )}
            </div>

            <p className="mt-2 font-mono text-sm font-bold text-slate-900 break-all dark:text-slate-100">
              {empresa?.binanceConfigurado
                ? empresa.ultimosDigitosBinance || '••••••••••••'
                : 'Sin credenciales registradas'}
            </p>
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
              {empresa?.binanceConfigurado
                ? 'Las llaves completas permanecen cifradas en servidor. Ingresa nuevas abajo solo si deseas rotarlas.'
                : 'Obligatoria para consultar Binance Pay y depósitos reales de tu cuenta.'}
            </p>
          </div>

          {/* Estado Gemini */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                API de Gemini IA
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

            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {empresa?.geminiPersonalizado
                ? 'Esta empresa utiliza su propia API Key de Gemini cifrada para la lectura visual de comprobantes.'
                : 'Opcional. Si la dejas vacía, se utilizará automáticamente la clave Gemini de respaldo del sistema.'}
            </p>

            {empresa?.geminiPersonalizado && (
              <button
                type="button"
                disabled={guardando}
                onClick={manejarUsarGeminiRespaldo}
                className="mt-2.5 min-h-[34px] cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:border-amber-500/60"
              >
                Volver a usar clave de respaldo
              </button>
            )}
          </div>
        </div>
      </section>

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
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
            >
              {mostrarClaves ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Ocultar</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Mostrar</span>
                </>
              )}
            </button>
          </div>

          <form onSubmit={manejarGuardar} className="space-y-4">
            <div>
              <label
                htmlFor="config-api-binance"
                className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                API Key de Binance {empresa?.binanceConfigurado ? '(opcional si no rotas)' : '*'}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400" aria-hidden="true" />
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
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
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
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <input
                  id="config-secreto-binance"
                  type={mostrarClaves ? 'text' : 'password'}
                  autoComplete="off"
                  value={secretoApiBinance}
                  onChange={(e) => setSecretoApiBinance(e.target.value)}
                  disabled={guardando}
                  placeholder="Pega aquí tu Secret Key de Binance"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="config-api-gemini"
                className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                <span>API Key de Gemini</span>
                <span className="font-normal text-slate-500 dark:text-slate-400">Opcional</span>
              </label>
              <div className="relative">
                <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  id="config-api-gemini"
                  type={mostrarClaves ? 'text' : 'password'}
                  autoComplete="off"
                  value={claveApiGemini}
                  onChange={(e) => setClaveApiGemini(e.target.value)}
                  disabled={guardando}
                  placeholder="Déjalo vacío para usar la clave Gemini de la plataforma"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 font-mono text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500"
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
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-all hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {guardando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Cifrando y guardando...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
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
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Al crear tu clave en <strong className="text-slate-900 dark:text-slate-200">Binance &gt; Gestión de API</strong>, habilita estrictamente el permiso de <strong className="text-slate-900 dark:text-slate-200">Solo Lectura</strong>.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <p className="mb-2 font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Activar únicamente
            </p>
            <ul className="space-y-1.5 text-slate-800 dark:text-slate-200">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  <strong>Habilitar Lectura (Enable Reading)</strong>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>Restringir acceso a la IP de tu servidor (recomendado)</span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs dark:border-rose-500/30 dark:bg-rose-500/10">
            <p className="mb-2 font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              Mantener siempre desactivados
            </p>
            <ul className="space-y-1.5 text-slate-800 dark:text-slate-200">
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Habilitar Retiros (Withdrawals)</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Trading Spot, Margen o Futuros</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Transferencias Internas o Escritura</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
