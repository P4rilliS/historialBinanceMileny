import { useEffect, useRef, useState } from 'react';
import {
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Copy,
  Landmark,
  Sparkles,
  Clock,
  ShieldAlert,
  KeyRound,
  AlertCircle,
  CreditCard
} from 'lucide-react';
import {
  formatearMonto,
  formatearFechaHora,
  etiquetaTipoOperacion
} from '../utilidades/formato.js';

export default function ModalResultadoPago({
  abierto,
  alCerrar,
  resultado,
  alIrAConfigurarApis,
  alAbrirSuscripcion
}) {
  const [mostrarDetalles, setMostrarDetalles] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const elementoPrevioRef = useRef(null);
  const botonCerrarSuperiorRef = useRef(null);

  // Reinicia el panel desplegable cada vez que cambia el resultado o se abre el modal
  useEffect(() => {
    setMostrarDetalles(false);
    setCopiado(false);
  }, [resultado, abierto]);

  // Cierre accesible mediante la tecla Escape y devolución de foco al cerrar
  useEffect(() => {
    if (!abierto) return undefined;

    elementoPrevioRef.current = document.activeElement;
    botonCerrarSuperiorRef.current?.focus();

    const manejarTecla = (evento) => {
      if (evento.key === 'Escape') {
        alCerrar();
      }
    };

    window.addEventListener('keydown', manejarTecla);
    return () => {
      window.removeEventListener('keydown', manejarTecla);
      if (elementoPrevioRef.current && typeof elementoPrevioRef.current.focus === 'function') {
        elementoPrevioRef.current.focus();
      }
    };
  }, [abierto, alCerrar]);

  if (!abierto || !resultado) {
    return null;
  }

  const codigoEstado = resultado?.codigoEstado;
  const datos = resultado?.datos || resultado;

  const esAprobado = datos?.exito === true;
  const esDuplicado = Boolean(datos?.esDuplicado === true || codigoEstado === 409);
  const esSuscripcionVencida = Boolean(
    !esAprobado &&
      (codigoEstado === 402 ||
        datos?.codigo === 'SUSCRIPCION_VENCIDA' ||
        /suscripci[oó]n.*(vencid|suspendid)|per[ií]odo de prueba.*vencido/i.test(
          datos?.mensaje || ''
        ))
  );

  const ordenRegistro = esDuplicado
    ? datos?.registroOriginal || null
    : datos?.transaccion || null;
  const datosIA = datos?.datosIA || null;
  const datosBinance = datos?.datosBinance || null;

  let configuracionVisual = {
    circulo:
      'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400',
    tituloColor: 'text-rose-700 dark:text-rose-400',
    titulo: 'PAGO NO VERIFICADO',
    etiquetaMotivo: 'Motivo del rechazo',
    cajaMotivo:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200',
    Icono: X
  };

  if (esAprobado) {
    configuracionVisual = {
      circulo:
        'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
      tituloColor: 'text-emerald-700 dark:text-emerald-400',
      titulo: '¡PAGO CONFIRMADO!',
      etiquetaMotivo: 'Confirmación oficial',
      cajaMotivo:
        'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200',
      Icono: Check
    };
  } else if (esDuplicado) {
    configuracionVisual = {
      circulo:
        'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400',
      tituloColor: 'text-amber-800 dark:text-amber-400',
      titulo: '¡PAGO DUPLICADO RECHAZADO!',
      etiquetaMotivo: 'Comprobante ya cobrado anteriormente',
      cajaMotivo:
        'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200',
      Icono: X
    };
  }

  const IconoPrincipal = configuracionVisual.Icono;

  const copiarIdTransaccion = async (textoId) => {
    if (!textoId) return;
    try {
      await navigator.clipboard.writeText(textoId);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Silencioso si el navegador restringe el portapapeles
    }
  };

  const manejarClicFondo = (evento) => {
    if (evento.target === evento.currentTarget) {
      alCerrar();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-auditoria"
      onClick={manejarClicFondo}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-100 sm:p-6">
        {/* Botón discreto X en esquina superior derecha */}
        <button
          ref={botonCerrarSuperiorRef}
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar ventana"
          className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-transparent text-slate-600 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* 1. Encabezado visual de alto impacto */}
        <div className="flex flex-col items-center pt-2 text-center">
          <div
            className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full shadow-sm sm:h-24 sm:w-24 ${configuracionVisual.circulo}`}
          >
            <IconoPrincipal className="h-12 w-12 stroke-[3] sm:h-14 sm:w-14" aria-hidden="true" />
          </div>

          <h2
            id="titulo-modal-auditoria"
            className={`text-lg font-extrabold tracking-tight sm:text-2xl ${configuracionVisual.tituloColor}`}
          >
            {configuracionVisual.titulo}
          </h2>
        </div>

        {/* 2. Resumen principal y motivo exacto */}
        <div className="mt-4 space-y-3">
          {esAprobado && ordenRegistro && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-center dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Monto Oficial Acreditado
              </p>
              <p className="mt-1 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {formatearMonto(ordenRegistro.monto, ordenRegistro.moneda)}
              </p>
            </div>
          )}

          {esAprobado ? (
            <p className="text-center text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {datos?.mensaje || 'Pago verificado exitosamente en Binance y registrado en la Base de Datos.'}
            </p>
          ) : (
            <div
              role="alert"
              aria-live="polite"
              className={`rounded-xl border p-3.5 text-xs leading-relaxed sm:text-sm ${configuracionVisual.cajaMotivo}`}
            >
              <div className="mb-1 flex items-center gap-1.5 font-bold">
                {esDuplicado ? (
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{configuracionVisual.etiquetaMotivo}</span>
              </div>
              <p className="break-words">
                {datos?.mensaje ||
                  'No fue posible validar esta operación con Inteligencia Artificial ni contra la API oficial de Binance.'}
              </p>
              {datosBinance?.motivo && datosBinance.motivo !== datos?.mensaje && (
                <p className="mt-2 border-t border-current/15 pt-2 text-xs opacity-90 break-words">
                  {datosBinance.motivo}
                </p>
              )}
            </div>
          )}

          {/* Acceso directo si falta configurar las claves de Binance */}
          {datos?.requiereConfiguracionBinance && alIrAConfigurarApis && (
            <button
              type="button"
              onClick={alIrAConfigurarApis}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-100 px-4 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-200 dark:border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30 sm:text-sm"
            >
              <KeyRound className="h-4 w-4" />
              <span>Ir a Configurar APIs</span>
            </button>
          )}
        </div>

        {/* 3. Botón desplegable "Ver detalles de la orden" */}
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setMostrarDetalles((previo) => !previo)}
            aria-expanded={mostrarDetalles}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:border-amber-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-amber-500/60 dark:hover:bg-slate-800 sm:text-sm"
          >
            {mostrarDetalles ? (
              <>
                <ChevronUp className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Ocultar detalles de la orden</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Ver detalles de la orden</span>
              </>
            )}
          </button>

          {mostrarDetalles && (
            <div className="mt-3 space-y-3">
              {/* Bloque A: Datos de la Orden o Registro Original */}
              {ordenRegistro && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <div className="flex min-w-0 items-center gap-1.5 font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                      <Landmark className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span className="truncate">
                        {esDuplicado ? 'Registro Original en Base de Datos' : 'Datos Oficiales de la Orden'}
                      </span>
                    </div>
                    {ordenRegistro.idTransaccion && (
                      <button
                        type="button"
                        onClick={() => copiarIdTransaccion(ordenRegistro.idTransaccion)}
                        className="inline-flex min-h-[30px] shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100"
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

                  <dl className="space-y-2">
                    <div>
                      <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                        ID de Transacción
                      </dt>
                      <dd className="font-mono text-xs font-semibold text-amber-700 break-all dark:text-amber-400">
                        {ordenRegistro.idTransaccion}
                      </dd>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                          Monto y Moneda
                        </dt>
                        <dd className="font-bold text-slate-900 dark:text-slate-100">
                          {formatearMonto(ordenRegistro.monto, ordenRegistro.moneda)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                          Canal de Binance
                        </dt>
                        <dd className="font-semibold text-slate-900 dark:text-slate-100">
                          {etiquetaTipoOperacion(ordenRegistro.tipoOperacionBinance)}
                        </dd>
                      </div>
                    </div>

                    <div>
                      <dt className="text-[11px] text-slate-600 dark:text-slate-400">Remitente</dt>
                      <dd className="text-slate-900 break-words dark:text-slate-100">
                        {ordenRegistro.remitente || 'No especificado'}
                      </dd>
                    </div>

                    <div
                      className={`rounded-lg border p-2.5 text-[11px] ${
                        esDuplicado
                          ? 'border-amber-300 bg-amber-100/70 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200'
                          : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          {esDuplicado ? 'Cobrado originalmente el: ' : 'Registrado en Base de Datos: '}
                          {formatearFechaHora(ordenRegistro.fechaRegistro)}
                        </span>
                      </div>
                      {esDuplicado && (
                        <p className="mt-1 font-bold text-amber-800 dark:text-amber-300">
                          Intentos duplicados acumulados: {ordenRegistro.intentosDuplicados ?? 1}
                        </p>
                      )}
                    </div>

                    {ordenRegistro.observaciones && (
                      <div className="rounded-lg border border-slate-200 bg-white p-2 text-[11px] text-slate-700 break-words dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-slate-100">Observación: </strong>
                        {ordenRegistro.observaciones}
                      </div>
                    )}
                  </dl>
                </div>
              )}

              {/* Bloque B: Datos leídos por Inteligencia Artificial */}
              {datosIA && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                      <Sparkles className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Datos Leídos por Inteligencia Artificial</span>
                    </div>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                      Confianza: {datosIA.confianzaPorcentaje ?? 0}%
                    </span>
                  </div>

                  <dl className="space-y-2">
                    <div>
                      <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                        ID Detectado en la Imagen
                      </dt>
                      <dd className="font-mono text-xs font-semibold text-amber-700 break-all dark:text-amber-400">
                        {datosIA.idTransaccion || 'No detectado'}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                          Monto Leído
                        </dt>
                        <dd className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatearMonto(datosIA.monto, datosIA.moneda)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] text-slate-600 dark:text-slate-400">
                          Confianza IA
                        </dt>
                        <dd className="font-semibold text-slate-900 dark:text-slate-100">
                          {datosIA.confianzaPorcentaje ?? 0}%
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>
              )}

              {/* Respaldo informativo cuando no hay ni registro ni datosIA (ej. ID manual no hallado) */}
              {!ordenRegistro && !datosIA && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  <p>
                    <strong className="text-slate-900 dark:text-slate-100">Etapa de detención: </strong>
                    {datos?.etapa || 'VALIDACIÓN'}
                  </p>
                  <p className="mt-1">
                    No se encontró ninguna orden registrada en la Base de Datos ni datos de captura asociados a este intento.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 4. Botón principal de cierre o acción directa de pago si venció la suscripción */}
        <div className="mt-5 space-y-2.5">
          {esSuscripcionVencida && alAbrirSuscripcion ? (
            <>
              <button
                type="button"
                onClick={alAbrirSuscripcion}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Pagar 5 USDT y Activar Cuenta Ahora</span>
              </button>
              <button
                type="button"
                onClick={alCerrar}
                className="flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cerrar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={alCerrar}
              className="flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              Entendido / Cerrar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
