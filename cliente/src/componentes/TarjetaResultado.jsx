import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Landmark,
  Copy,
  Check,
  ShieldAlert,
  Clock,
  KeyRound
} from 'lucide-react';
import {
  formatearMonto,
  formatearFechaHora,
  etiquetaTipoOperacion,
  etiquetaOrigenVerificacion
} from '../utilidades/formato.js';

export default function TarjetaResultado({ resultado, alIrAConfigurarApis }) {
  const [copiado, setCopiado] = useState(false);

  if (!resultado) {
    return (
      <section className="flex h-full min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/80 p-6 text-center shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20]/60 dark:shadow-none">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-amber-800 dark:border-slate-800 dark:bg-[#0b0e11] dark:text-amber-400">
          <Landmark className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
          Dictamen de Auditoría en Espera
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
          Cuando verifiques un comprobante o ID manual, aquí verás el diagnóstico completo: lectura con Inteligencia Artificial, filtro de duplicados y confirmación real de Binance.
        </p>
      </section>
    );
  }

  const { codigoEstado, datos } = resultado;
  const esDuplicado = Boolean(datos?.esDuplicado || codigoEstado === 409);
  const esExitoso = Boolean(datos?.exito && codigoEstado === 201);
  const esDiscrepante = esExitoso && datos?.transaccion?.estado === 'MONTO_DISCREPANTE';

  let estiloBanner = {
    contenedor:
      'border-rose-200 bg-rose-100/80 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-100',
    iconoColor: 'text-rose-600 dark:text-rose-400',
    subtituloColor: 'text-rose-700 dark:text-rose-200',
    titulo: 'Pago Rechazado / No Verificado',
    subtitulo: `Operación detenida en etapa: ${datos?.etapa || 'DESCONOCIDA'}`,
    Icono: XCircle
  };

  if (esExitoso && !esDiscrepante) {
    estiloBanner = {
      contenedor:
        'border-emerald-200 bg-emerald-100/80 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-100',
      iconoColor: 'text-emerald-600 dark:text-emerald-400',
      subtituloColor: 'text-emerald-800 dark:text-emerald-200',
      titulo: 'Pago Verificado y Blindado',
      subtitulo: 'Confirmado en Binance y registrado en la Base de Datos sin duplicidad.',
      Icono: CheckCircle2
    };
  } else if (esDiscrepante) {
    estiloBanner = {
      contenedor:
        'border-amber-300 bg-amber-100/90 text-amber-950 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-100',
      iconoColor: 'text-amber-600 dark:text-amber-400',
      subtituloColor: 'text-amber-800 dark:text-amber-200',
      titulo: 'Pago Acreditado con Observación',
      subtitulo: 'El pago existe en Binance con una diferencia registrada en observaciones.',
      Icono: AlertTriangle
    };
  } else if (esDuplicado) {
    estiloBanner = {
      contenedor:
        'border-amber-300 bg-amber-100/90 text-amber-950 dark:border-amber-500/60 dark:bg-amber-500/20 dark:text-amber-100',
      iconoColor: 'text-amber-700 dark:text-amber-400',
      subtituloColor: 'text-amber-800 dark:text-amber-200',
      titulo: 'Alerta: Intento de Pago Duplicado Bloqueado',
      subtitulo: 'Este comprobante ya fue auditado anteriormente. El intento quedó contabilizado.',
      Icono: ShieldAlert
    };
  }

  const IconoBanner = estiloBanner.Icono;
  const datosIA = datos?.datosIA || null;
  const registroConfirmado = esDuplicado
    ? datos?.registroOriginal
    : datos?.transaccion || null;
  const datosBinance = datos?.datosBinance || null;

  const idParaCopiar =
    registroConfirmado?.idTransaccion ||
    datosBinance?.idOficial ||
    datosIA?.idTransaccion ||
    '';

  const copiarIdentificador = async () => {
    if (!idParaCopiar) return;
    try {
      await navigator.clipboard.writeText(idParaCopiar);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Silencioso si el navegador bloquea el portapapeles
    }
  };

  return (
    <section className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6">
      {/* Encabezado de dictamen */}
      <div
        role={esExitoso ? 'status' : 'alert'}
        aria-live="polite"
        className={`rounded-xl border p-4 transition-colors duration-300 ${estiloBanner.contenedor}`}
      >
        <div className="flex items-start gap-3">
          <IconoBanner className={`mt-0.5 h-6 w-6 shrink-0 ${estiloBanner.iconoColor}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold sm:text-base">{estiloBanner.titulo}</h3>
            <p className={`mt-0.5 text-xs ${estiloBanner.subtituloColor}`}>
              {estiloBanner.subtitulo}
            </p>
            {datos?.mensaje && (
              <p className="mt-2 rounded-lg bg-white/80 p-2.5 text-xs leading-relaxed text-slate-900 break-words dark:bg-[#0b0e11]/70 dark:text-slate-100">
                {datos.mensaje}
              </p>
            )}
            {datos?.requiereConfiguracionBinance && alIrAConfigurarApis && (
              <button
                type="button"
                onClick={alIrAConfigurarApis}
                className="mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-500"
              >
                <KeyRound className="h-4 w-4" />
                <span>Ir a Configurar APIs</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tarjetas de comparación: Inteligencia Artificial vs Binance / Base de Datos */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Columna 1: Datos extraídos por Inteligencia Artificial */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h4 className="truncate text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                Lectura de Inteligencia Artificial
              </h4>
            </div>
            {datosIA && (
              <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                Confianza: {datosIA.confianzaPorcentaje ?? 0}%
              </span>
            )}
          </div>

          {datosIA ? (
            <div className="space-y-3 text-xs">
              {/* Barra de confianza */}
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>Nivel de certeza visual</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {datosIA.confianzaPorcentaje ?? 0}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      (datosIA.confianzaPorcentaje ?? 0) >= 80
                        ? 'bg-emerald-500'
                        : (datosIA.confianzaPorcentaje ?? 0) >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.max(0, datosIA.confianzaPorcentaje ?? 0))}%`
                    }}
                  />
                </div>
              </div>

              <dl className="space-y-2">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">ID Extraído</dt>
                  <dd className="font-mono text-xs font-semibold text-amber-700 break-all dark:text-amber-400">
                    {datosIA.idTransaccion || 'No detectado'}
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <dt className="text-[11px] text-slate-600 dark:text-slate-400">Monto Leído</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatearMonto(datosIA.monto, datosIA.moneda)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-600 dark:text-slate-400">Tipo Detectado</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {etiquetaTipoOperacion(datosIA.tipoOperacion)}
                    </dd>
                  </div>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Remitente Visible</dt>
                  <dd className="text-slate-900 break-words dark:text-slate-100">
                    {datosIA.remitente || 'No especificado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Fecha del Comprobante</dt>
                  <dd className="text-slate-900 dark:text-slate-100">
                    {datosIA.fechaComprobante || 'No visible en imagen'}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Esta auditoría se ejecutó mediante ingreso manual de identificador, por lo que se omitió la lectura visual por cámara/imagen con Inteligencia Artificial.
            </p>
          )}
        </div>

        {/* Columna 2: Datos oficiales de Binance / Registro en Base de Datos */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-800">
            <div className="flex min-w-0 items-center gap-2">
              <Landmark className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <h4 className="truncate text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                {esDuplicado ? 'Cobro Original en Base de Datos' : 'Confirmación Binance y Base de Datos'}
              </h4>
            </div>
            {idParaCopiar && (
              <button
                type="button"
                onClick={copiarIdentificador}
                className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-800 transition-colors hover:border-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:border-amber-500/60"
              >
                {copiado ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                    <span>Copiar ID</span>
                  </>
                )}
              </button>
            )}
          </div>

          {registroConfirmado ? (
            <dl className="space-y-2.5 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-[11px] text-slate-600 dark:text-slate-400">ID Blindado</dt>
                <dd className="font-mono text-xs font-semibold text-emerald-700 break-all dark:text-emerald-300">
                  {registroConfirmado.idTransaccion}
                </dd>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Monto Oficial</dt>
                  <dd className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {formatearMonto(registroConfirmado.monto, registroConfirmado.moneda)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Canal Binance</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {etiquetaTipoOperacion(registroConfirmado.tipoOperacionBinance)}
                  </dd>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Origen Auditoría</dt>
                  <dd className="text-slate-900 dark:text-slate-100">
                    {etiquetaOrigenVerificacion(registroConfirmado.origenVerificacion)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-600 dark:text-slate-400">Intentos Duplicados</dt>
                  <dd
                    className={`font-bold ${
                      (registroConfirmado.intentosDuplicados || 0) > 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {registroConfirmado.intentosDuplicados ?? 0} bloqueado(s)
                  </dd>
                </div>
              </div>

              <div>
                <dt className="text-[11px] text-slate-600 dark:text-slate-400">Remitente</dt>
                <dd className="text-slate-900 break-words dark:text-slate-100">
                  {registroConfirmado.remitente || 'No especificado'}
                </dd>
              </div>

              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300">
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>
                  Registrado el {formatearFechaHora(registroConfirmado.fechaRegistro)}
                </span>
              </div>

              {registroConfirmado.observaciones && (
                <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700 break-words dark:border-slate-800 dark:bg-[#181a20]/80 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Observación:{' '}
                  </span>
                  {registroConfirmado.observaciones}
                </div>
              )}
            </dl>
          ) : (
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <p>
                No se generó ningún registro en la Base de Datos porque la validación oficial no fue superada.
              </p>
              {datosBinance?.motivo && (
                <div className="rounded-lg border border-rose-200 bg-rose-100 p-2.5 text-rose-700 break-words dark:border-rose-500/30 dark:bg-rose-500/20 dark:text-rose-300">
                  {datosBinance.motivo}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
