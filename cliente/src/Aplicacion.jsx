import { useState } from 'react';
import { AlertTriangle, KeyRound, Loader2 } from 'lucide-react';
import { usarSesion } from './contexto/ContextoSesion.jsx';
import PantallaAcceso from './componentes/PantallaAcceso.jsx';
import BarraNavegacion from './componentes/BarraNavegacion.jsx';
import CargadorComprobante from './componentes/CargadorComprobante.jsx';
import TarjetaResultado from './componentes/TarjetaResultado.jsx';
import ModalResultadoPago from './componentes/ModalResultadoPago.jsx';
import HistorialReportes from './componentes/HistorialReportes.jsx';
import ConfiguracionApis from './componentes/ConfiguracionApis.jsx';
import { verificarPago } from './servicios/apiPagos.js';

export default function Aplicacion() {
  const { empresa, estaAutenticado, verificandoSesion, cerrarSesion } = usarSesion();

  const [pestanaActiva, setPestanaActiva] = useState('verificar');
  const [procesando, setProcesando] = useState(false);
  const [resultadoAuditoria, setResultadoAuditoria] = useState(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [contadorRecargaHistorial, setContadorRecargaHistorial] = useState(0);

  const manejarCerrarSesion = () => {
    setResultadoAuditoria(null);
    setModalAbierto(false);
    setPestanaActiva('verificar');
    cerrarSesion();
  };

  const manejarAuditoria = async ({ archivoComprobante, idManual }) => {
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

      setResultadoAuditoria(respuesta);
      setModalAbierto(true);

      if (respuesta.codigoEstado === 201 || respuesta.codigoEstado === 409) {
        setContadorRecargaHistorial((valor) => valor + 1);
      }
    } catch (error) {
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

  if (verificandoSesion) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-slate-100 text-sm text-slate-600 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-400">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500 dark:text-amber-400" />
        <span>Verificando sesión empresarial...</span>
      </div>
    );
  }

  if (!estaAutenticado) {
    return <PantallaAcceso />;
  }

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden bg-slate-100 text-slate-900 transition-colors duration-300 dark:bg-[#0b0e11] dark:text-slate-100">
      <BarraNavegacion
        pestanaActiva={pestanaActiva}
        alCambiarPestana={setPestanaActiva}
        empresa={empresa}
        alCerrarSesion={manejarCerrarSesion}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {/* Aviso directo si la empresa aún no ha guardado sus claves de Binance */}
        {!empresa?.binanceConfigurado && pestanaActiva !== 'configurar' && (
          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 shadow-sm transition-colors duration-300 dark:border-amber-500/45 dark:bg-amber-500/10 dark:text-amber-200 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="min-w-0 leading-relaxed break-words">
                <strong>Acción requerida para {empresa?.nombreEmpresa}:</strong> Aún no has configurado tu{' '}
                <strong>API Key</strong> y <strong>Secret Key</strong> de Binance (Solo Lectura). Configúralas ahora para comenzar a verificar pagos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPestanaActiva('configurar')}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-500"
            >
              <KeyRound className="h-4 w-4" />
              <span>Configurar APIs</span>
            </button>
          </div>
        )}

        {pestanaActiva === 'verificar' && (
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

        {pestanaActiva === 'historial' && (
          <HistorialReportes contadorRecarga={contadorRecargaHistorial} />
        )}

        {pestanaActiva === 'configurar' && <ConfiguracionApis />}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 transition-colors duration-300 dark:border-slate-800 dark:bg-[#0b0e11]">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-3 text-center text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 sm:text-left">
          <p>
            Auditoría Binance IA · Plataforma Multiempresa Cifrada (AES-256-GCM · JWT)
          </p>
          <p className="truncate">Sesión activa: {empresa?.correo}</p>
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
      />
    </div>
  );
}
