import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, KeyRound, Loader2, CreditCard } from 'lucide-react';
import { usarSesion } from './contexto/ContextoSesion.jsx';
import PaginaBienvenida from './componentes/PaginaBienvenida.jsx';
import PantallaAcceso from './componentes/PantallaAcceso.jsx';
import BarraNavegacion from './componentes/BarraNavegacion.jsx';
import CargadorComprobante from './componentes/CargadorComprobante.jsx';
import TarjetaResultado from './componentes/TarjetaResultado.jsx';
import ModalResultadoPago from './componentes/ModalResultadoPago.jsx';
import ModalSuscripcion from './componentes/ModalSuscripcion.jsx';
import PanelSuperAdmin from './componentes/PanelSuperAdmin.jsx';
import HistorialReportes from './componentes/HistorialReportes.jsx';
import HistorialPagosSuperAdmin from './componentes/HistorialPagosSuperAdmin.jsx';
import ConfiguracionApis from './componentes/ConfiguracionApis.jsx';
import BannerCookies from './componentes/BannerCookies.jsx';
import ModalDocumentoLegal from './componentes/ModalDocumentoLegal.jsx';
import SugerenciaInstalarApp from './componentes/SugerenciaInstalarApp.jsx';
import { verificarPago, obtenerEstadoSuscripcion } from './servicios/apiPagos.js';

export default function Aplicacion() {
  const {
    empresa,
    estaAutenticado,
    verificandoSesion,
    guardarSesion,
    actualizarEmpresa,
    cerrarSesion
  } = usarSesion();

  const [vistaPublica, setVistaPublica] = useState('bienvenida'); // 'bienvenida' | 'acceso'
  const [modoAccesoInicial, setModoAccesoInicial] = useState('INICIAR');
  const [documentoLegalAbierto, setDocumentoLegalAbierto] = useState(null);
  const [forzarBannerCookies, setForzarBannerCookies] = useState(false);

  const [pestanaActiva, setPestanaActiva] = useState('verificar');
  const [procesando, setProcesando] = useState(false);
  const [resultadoAuditoria, setResultadoAuditoria] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [contadorRecargaHistorial, setContadorRecargaHistorial] = useState(0);

  // Estado de suscripción y muro de pago
  const [infoSuscripcion, setInfoSuscripcion] = useState(null);
  const [datosPagoSuscripcion, setDatosPagoSuscripcion] = useState(null);
  const [modalSuscripcionAbierto, setModalSuscripcionAbierto] = useState(false);

  const cargarEstadoSuscripcion = useCallback(async () => {
    if (!estaAutenticado) return;
    try {
      const respuesta = await obtenerEstadoSuscripcion();
      if (respuesta?.suscripcion) {
        setInfoSuscripcion(respuesta.suscripcion);
        setDatosPagoSuscripcion(respuesta.datosPago || null);
        if (respuesta.suscripcion.bloqueada) {
          setModalSuscripcionAbierto(true);
        }
      }
    } catch {
      // Silencioso si el servidor no responde temporalmente
    }
  }, [estaAutenticado]);

  useEffect(() => {
    if (estaAutenticado) {
      cargarEstadoSuscripcion();
      if (empresa?.rol === 'superadmin') {
        setPestanaActiva((actual) => (actual === 'verificar' ? 'superadmin' : actual));
      } else {
        setPestanaActiva((actual) => (actual === 'superadmin' ? 'verificar' : actual));
      }
    } else {
      setInfoSuscripcion(null);
      setDatosPagoSuscripcion(null);
      setModalSuscripcionAbierto(false);
    }
  }, [estaAutenticado, empresa?.rol, cargarEstadoSuscripcion]);

  const abrirAcceso = (modo) => {
    setModoAccesoInicial(modo);
    setVistaPublica('acceso');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const manejarCerrarSesion = () => {
    setResultadoAuditoria(null);
    setModalAbierto(false);
    setModalSuscripcionAbierto(false);
    setPestanaActiva('verificar');
    setVistaPublica('bienvenida');
    cerrarSesion();
  };

  const manejarPagoSuscripcionConfirmado = (datosRespuesta) => {
    if (datosRespuesta?.token && datosRespuesta?.empresa) {
      guardarSesion(datosRespuesta.token, datosRespuesta.empresa);
    } else if (datosRespuesta?.empresa) {
      actualizarEmpresa(datosRespuesta.empresa);
    }
    cargarEstadoSuscripcion();
  };

  const manejarAuditoria = async ({ archivoComprobante, idManual }) => {
    const esSuperAdmin = empresa?.rol === 'superadmin';
    if (!esSuperAdmin && infoSuscripcion?.bloqueada) {
      setModalSuscripcionAbierto(true);
      return;
    }

    if (!empresa?.binanceConfigurado) {
      setResultadoAuditoria({
        codigoEstado: 400,
        datos: {
          exito: false,
          etapa: 'CONFIGURACION_API',
          requiereConfiguracionBinance: true,
          mensaje:
            'Tu empresa aún no ha configurado sus credenciales de Binance. Guarda tu API Key y Secret Key en "Configurar APIs" antes de verificar pagos.'
        }
      });
      setModalAbierto(true);
      return;
    }

    setProcesando(true);
    setResultadoAuditoria(null);
    setModalAbierto(false);

    try {
      const respuesta = await verificarPago({
        archivoComprobante,
        idManual
      });

      // Si el backend bloquea con HTTP 402 (suscripción vencida/suspendida), abrir muro de pago
      if (
        respuesta.codigoEstado === 402 ||
        respuesta.datos?.codigo === 'SUSCRIPCION_VENCIDA'
      ) {
        cargarEstadoSuscripcion();
        setModalSuscripcionAbierto(true);
        return;
      }

      setResultadoAuditoria(respuesta);
      setModalAbierto(true);

      if (respuesta.codigoEstado === 201 || respuesta.codigoEstado === 409) {
        setContadorRecargaHistorial((valor) => valor + 1);
      }
    } catch (error) {
      if (error?.response?.status === 402) {
        cargarEstadoSuscripcion();
        setModalSuscripcionAbierto(true);
        return;
      }

      setResultadoAuditoria({
        codigoEstado: error?.response?.status || 500,
        datos: error?.response?.data || {
          exito: false,
          etapa: 'AUDITORIA',
          mensaje: 'Ocurrió un error inesperado al verificar el pago. Intenta nuevamente.'
        }
      });
      setModalAbierto(true);
    } finally {
      setProcesando(false);
    }
  };

  const renderizarCapasLegalesGlobales = () => (
    <>
      <BannerCookies
        forzarVisible={forzarBannerCookies}
        alCerrarPreferencias={() => setForzarBannerCookies(false)}
        alAbrirPoliticaCookies={() => setDocumentoLegalAbierto('cookies')}
      />
      <ModalDocumentoLegal
        documentoId={documentoLegalAbierto}
        alCerrar={() => setDocumentoLegalAbierto(null)}
      />
    </>
  );

  if (verificandoSesion) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-slate-100 text-sm text-slate-700 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-300">
        <Loader2
          className="h-8 w-8 animate-spin text-amber-700 dark:text-amber-400"
          aria-hidden="true"
        />
        <span>Verificando sesión empresarial...</span>
      </div>
    );
  }

  if (!estaAutenticado) {
    return (
      <>
        {vistaPublica === 'bienvenida' ? (
          <PaginaBienvenida
            alIrAIniciarSesion={() => abrirAcceso('INICIAR')}
            alIrARegistrarEmpresa={() => abrirAcceso('REGISTRAR')}
            alAbrirDocumentoLegal={setDocumentoLegalAbierto}
            alAbrirPreferenciasCookies={() => setForzarBannerCookies(true)}
          />
        ) : (
          <PantallaAcceso
            modoInicial={modoAccesoInicial}
            alVolverInicio={() => {
              setVistaPublica('bienvenida');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            alAbrirDocumentoLegal={setDocumentoLegalAbierto}
          />
        )}
        {renderizarCapasLegalesGlobales()}
      </>
    );
  }

  const esSuperAdmin = empresa?.rol === 'superadmin';
  const suscripcionBloqueada = !esSuperAdmin && Boolean(infoSuscripcion?.bloqueada);

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-100">
      <BarraNavegacion
        pestanaActiva={pestanaActiva}
        alCambiarPestana={setPestanaActiva}
        empresa={empresa}
        infoSuscripcion={infoSuscripcion}
        alAbrirMembresia={() => {
          cargarEstadoSuscripcion();
          setModalSuscripcionAbierto(true);
        }}
        alCerrarSesion={manejarCerrarSesion}
      />

      {/* Sugerencia automática de instalación PWA en la vista interna */}
      <SugerenciaInstalarApp />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {/* Banner persistente si la suscripción está vencida o suspendida */}
        {suscripcionBloqueada && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-5 flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-100 p-4 text-xs text-rose-900 shadow-sm dark:border-rose-500/45 dark:bg-rose-500/15 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
                aria-hidden="true"
              />
              <p className="min-w-0 leading-relaxed break-words">
                <strong>Suscripción vencida:</strong> Puedes consultar tu historial, pero las nuevas auditorías están pausadas hasta renovar tu membresía ({datosPagoSuscripcion?.montoMensualUsdt ?? 5} USDT por Binance Pay).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalSuscripcionAbierto(true)}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span>Renovar Ahora</span>
            </button>
          </div>
        )}

        {/* Aviso directo si la empresa aún no ha guardado sus claves de Binance */}
        {!empresa?.binanceConfigurado &&
          pestanaActiva !== 'configurar' &&
          pestanaActiva !== 'superadmin' && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 shadow-sm transition-colors duration-300 dark:border-amber-500/45 dark:bg-amber-500/10 dark:text-amber-200 dark:shadow-none sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
                <p className="min-w-0 leading-relaxed break-words">
                  <strong>Acción requerida para {empresa?.nombreEmpresa}:</strong> Aún no has configurado tu{' '}
                  <strong>API Key</strong> y <strong>Secret Key</strong> de Binance (Solo Lectura). Configúralas ahora para comenzar a verificar pagos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPestanaActiva('configurar')}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>Configurar APIs</span>
              </button>
            </div>
          )}

        {pestanaActiva === 'verificar' && !esSuperAdmin && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <CargadorComprobante
                procesando={procesando}
                alEnviarAuditoria={manejarAuditoria}
              />
            </div>

            <div className="min-w-0 lg:col-span-7">
              <TarjetaResultado
                resultado={resultadoAuditoria}
                alIrAConfigurarApis={() => setPestanaActiva('configurar')}
              />
            </div>
          </div>
        )}

        {pestanaActiva === 'historial' &&
          (esSuperAdmin ? (
            <HistorialPagosSuperAdmin />
          ) : (
            <HistorialReportes contadorRecarga={contadorRecargaHistorial} />
          ))}

        {pestanaActiva === 'configurar' && <ConfiguracionApis />}

        {(pestanaActiva === 'superadmin' || (esSuperAdmin && pestanaActiva === 'verificar')) &&
          esSuperAdmin && <PanelSuperAdmin />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 transition-colors duration-300 dark:border-slate-800 dark:bg-[#0b0e11]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-3 text-center text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 sm:text-left">
          <p>
            Auditoría Binance IA · Sesión activa:{' '}
            <strong className="text-slate-900 dark:text-slate-200">{empresa?.correo}</strong>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setDocumentoLegalAbierto('privacidad')}
              className="cursor-pointer font-semibold hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-400"
            >
              Privacidad
            </button>
            <button
              type="button"
              onClick={() => setDocumentoLegalAbierto('terminos')}
              className="cursor-pointer font-semibold hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-400"
            >
              Términos
            </button>
            <button
              type="button"
              onClick={() => setForzarBannerCookies(true)}
              className="cursor-pointer font-semibold hover:text-amber-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-400"
            >
              Preferencias de Cookies
            </button>
          </div>
        </div>
      </footer>

      {/* Modal automático de resultado de auditoría */}
      <ModalResultadoPago
        abierto={modalAbierto}
        alCerrar={() => setModalAbierto(false)}
        resultado={resultadoAuditoria}
        alIrAConfigurarApis={() => {
          setModalAbierto(false);
          setPestanaActiva('configurar');
        }}
        alAbrirSuscripcion={() => {
          setModalAbierto(false);
          cargarEstadoSuscripcion();
          setModalSuscripcionAbierto(true);
        }}
      />

      {/* Modal de Suscripción y Renovación por Binance Pay */}
      {!esSuperAdmin && (
        <ModalSuscripcion
          abierto={modalSuscripcionAbierto}
          alCerrar={() => setModalSuscripcionAbierto(false)}
          infoSuscripcion={infoSuscripcion}
          datosPago={datosPagoSuscripcion}
          alPagoConfirmado={manejarPagoSuscripcionConfirmado}
        />
      )}

      {renderizarCapasLegalesGlobales()}
    </div>
  );
}
