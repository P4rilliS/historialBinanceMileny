import { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Loader2,
  AlertCircle,
  KeyRound,
  Database,
  ArrowLeft
} from 'lucide-react';
import { iniciarSesionEmpresa, registrarEmpresa } from '../servicios/apiPagos.js';
import { usarSesion } from '../contexto/ContextoSesion.jsx';
import InterruptorTema from './InterruptorTema.jsx';

export default function PantallaAcceso({
  modoInicial = 'INICIAR',
  alVolverInicio,
  alAbrirDocumentoLegal
}) {
  const { guardarSesion } = usarSesion();

  const [modoFormulario, setModoFormulario] = useState(modoInicial); // 'INICIAR' | 'REGISTRAR'
  const [nombreEmpresa, setNombreEmpresa] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [mostrarContrasena, setMostrarContrasena] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensajeError, setMensajeError] = useState('');

  useEffect(() => {
    setModoFormulario(modoInicial);
    setMensajeError('');
  }, [modoInicial]);

  const cambiarModo = (nuevoModo) => {
    setModoFormulario(nuevoModo);
    setMensajeError('');
    setConfirmarContrasena('');
  };

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setMensajeError('');

    if (modoFormulario === 'REGISTRAR') {
      if (nombreEmpresa.trim().length < 2) {
        setMensajeError('Ingresa el nombre de tu empresa (mínimo 2 caracteres).');
        return;
      }
      if (contrasena.length < 6) {
        setMensajeError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (contrasena !== confirmarContrasena) {
        setMensajeError('Las contraseñas no coinciden.');
        return;
      }
    }

    setEnviando(true);
    try {
      const respuesta =
        modoFormulario === 'REGISTRAR'
          ? await registrarEmpresa({
              nombreEmpresa: nombreEmpresa.trim(),
              correo: correo.trim(),
              contrasena
            })
          : await iniciarSesionEmpresa({
              correo: correo.trim(),
              contrasena
            });

      if (respuesta?.token && respuesta?.empresa) {
        guardarSesion(respuesta.token, respuesta.empresa);
      } else {
        setMensajeError('Respuesta inesperada del servidor. Intenta nuevamente.');
      }
    } catch (error) {
      setMensajeError(
        error?.response?.data?.mensaje ||
          'No se pudo conectar con el servidor. Verifica que el backend esté activo.'
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full max-w-full flex-col items-center justify-center overflow-x-hidden bg-slate-100 px-3 py-20 text-slate-900 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-100 sm:px-6">
      {/* Barra superior: Volver al inicio + Interruptor de tema */}
      <div className="absolute inset-x-0 top-0 z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-3 py-4 sm:px-6">
        {alVolverInicio ? (
          <button
            type="button"
            onClick={alVolverInicio}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:bg-slate-800 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Volver al inicio</span>
          </button>
        ) : (
          <span />
        )}

        <InterruptorTema />
      </div>

      <main className="w-full max-w-md space-y-6">
        {/* Encabezado de marca */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300 bg-amber-100 text-amber-800 shadow-md dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
            <ShieldCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            Auditoría Binance IA
          </h1>
          <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 sm:text-sm">
            Plataforma multiempresa de verificación de pagos en Binance
          </p>
        </div>

        {/* Tarjeta de autenticación */}
        <section
          aria-label={
            modoFormulario === 'REGISTRAR'
              ? 'Formulario de registro empresarial'
              : 'Formulario de inicio de sesión'
          }
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6"
        >
          {/* Selector Iniciar Sesión / Registrar Empresa */}
          <div
            role="tablist"
            aria-label="Modo de acceso"
            className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modoFormulario === 'INICIAR'}
              disabled={enviando}
              onClick={() => cambiarModo('INICIAR')}
              className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:text-sm ${
                modoFormulario === 'INICIAR'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-100'
              }`}
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Iniciar Sesión</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modoFormulario === 'REGISTRAR'}
              disabled={enviando}
              onClick={() => cambiarModo('REGISTRAR')}
              className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:text-sm ${
                modoFormulario === 'REGISTRAR'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-slate-100'
              }`}
            >
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Registrar Empresa</span>
            </button>
          </div>

          <form onSubmit={manejarEnvio} className="space-y-4">
            {modoFormulario === 'REGISTRAR' && (
              <div>
                <label
                  htmlFor="acceso-nombre-empresa"
                  className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                >
                  Nombre de la Empresa
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="acceso-nombre-empresa"
                    type="text"
                    required
                    autoComplete="organization"
                    value={nombreEmpresa}
                    onChange={(e) => setNombreEmpresa(e.target.value)}
                    disabled={enviando}
                    placeholder="Ej: Comercializadora Andes C.A."
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="acceso-correo"
                className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
              >
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="acceso-correo"
                  type="email"
                  required
                  autoComplete="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  disabled={enviando}
                  placeholder="administracion@tuempresa.com"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="acceso-contrasena"
                className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="acceso-contrasena"
                  type={mostrarContrasena ? 'text' : 'password'}
                  required
                  autoComplete={
                    modoFormulario === 'REGISTRAR' ? 'new-password' : 'current-password'
                  }
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  disabled={enviando}
                  placeholder="Mínimo 6 caracteres"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-11 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setMostrarContrasena((previo) => !previo)}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-300 dark:hover:text-white"
                  aria-label={mostrarContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {mostrarContrasena ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {modoFormulario === 'REGISTRAR' && (
              <div>
                <label
                  htmlFor="acceso-confirmar-contrasena"
                  className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                >
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="acceso-confirmar-contrasena"
                    type={mostrarContrasena ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmarContrasena}
                    onChange={(e) => setConfirmarContrasena(e.target.value)}
                    disabled={enviando}
                    placeholder="Repite tu contraseña"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3.5 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {mensajeError && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-100 p-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{mensajeError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={enviando}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-all hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {enviando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>
                    {modoFormulario === 'REGISTRAR'
                      ? 'Creando cuenta empresarial...'
                      : 'Verificando acceso...'}
                  </span>
                </>
              ) : modoFormulario === 'REGISTRAR' ? (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Crear Cuenta de Empresa</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Ingresar al Panel</span>
                </>
              )}
            </button>

            {alAbrirDocumentoLegal && (
              <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                Al continuar aceptas nuestros{' '}
                <button
                  type="button"
                  onClick={() => alAbrirDocumentoLegal('terminos')}
                  className="cursor-pointer font-bold text-amber-800 underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400"
                >
                  Términos y Condiciones
                </button>{' '}
                y la{' '}
                <button
                  type="button"
                  onClick={() => alAbrirDocumentoLegal('privacidad')}
                  className="cursor-pointer font-bold text-amber-800 underline underline-offset-2 hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-amber-400"
                >
                  Política de Privacidad
                </button>
                .
              </p>
            )}
          </form>
        </section>

        {/* Garantías de seguridad */}
        <div className="grid grid-cols-1 gap-2.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 sm:grid-cols-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
            <KeyRound
              className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>Claves API cifradas con AES-256-GCM</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none">
            <Database
              className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Historial y anti-duplicados aislados</span>
          </div>
        </div>
      </main>
    </div>
  );
}
