import { useEffect, useRef, useState } from 'react';
import {
  X,
  Copy,
  Check,
  CreditCard,
  ImagePlus,
  Keyboard,
  UploadCloud,
  ClipboardPaste,
  ShieldCheck,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Calendar,
  Wallet,
  Info
} from 'lucide-react';
import { verificarPagoSuscripcion } from '../servicios/apiPagos.js';
import { formatearFechaHora } from '../utilidades/formato.js';

const TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024;

const formatearDolar = (valor) => `$${Number(valor || 0).toFixed(2)} USDT`;

export default function ModalSuscripcion({
  abierto,
  alCerrar,
  infoSuscripcion,
  datosPago,
  alPagoConfirmado
}) {
  const [modoEntrada, setModoEntrada] = useState('CAPTURE_IA'); // 'CAPTURE_IA' | 'ID_MANUAL'
  const [archivoImagen, setArchivoImagen] = useState(null);
  const [vistaPreviaUrl, setVistaPreviaUrl] = useState('');
  const [idTransaccionBinance, setIdTransaccionBinance] = useState('');
  const [arrastrando, setArrastrando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorLocal, setErrorLocal] = useState('');
  const [payIdCopiado, setPayIdCopiado] = useState(false);
  const [resultadoPago, setResultadoPago] = useState(null);

  const referenciaInputArchivo = useRef(null);
  const botonCerrarRef = useRef(null);
  const elementoPrevioRef = useRef(null);

  const estaBloqueada = Boolean(infoSuscripcion?.bloqueada);
  const costoMensual =
    Number(infoSuscripcion?.costoMensualUsdt ?? datosPago?.montoMensualUsdt) || 5;
  const saldoAcumulado = Number(infoSuscripcion?.saldoAcumuladoUsdt || 0);
  const montoFaltante =
    infoSuscripcion?.montoFaltanteUsdt !== undefined
      ? Number(infoSuscripcion.montoFaltanteUsdt)
      : saldoAcumulado > 0
        ? Number((costoMensual - saldoAcumulado).toFixed(2))
        : costoMensual;

  const binancePayId = datosPago?.binancePayId || '58970158';
  const nombreReceptor = datosPago?.nombreReceptorPay || 'Auditoría Binance IA';

  useEffect(() => {
    if (!archivoImagen) {
      setVistaPreviaUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(archivoImagen);
    setVistaPreviaUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [archivoImagen]);

  useEffect(() => {
    if (!abierto) return undefined;

    elementoPrevioRef.current = document.activeElement;
    botonCerrarRef.current?.focus();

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

  useEffect(() => {
    if (!abierto || modoEntrada !== 'CAPTURE_IA' || enviando) return undefined;

    const escucharPegado = (evento) => {
      const items = evento.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const archivo = item.getAsFile();
          if (archivo) {
            evento.preventDefault();
            validarYCargarArchivo(archivo);
            return;
          }
        }
      }
    };

    window.addEventListener('paste', escucharPegado);
    return () => window.removeEventListener('paste', escucharPegado);
  });

  const validarYCargarArchivo = (archivo) => {
    setErrorLocal('');
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      setErrorLocal('Selecciona una imagen válida (PNG, JPG o WEBP).');
      return;
    }
    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      setErrorLocal('La imagen supera el máximo de 8 MB.');
      return;
    }
    setArchivoImagen(archivo);
  };

  const copiarPayId = async () => {
    if (!binancePayId) return;
    try {
      await navigator.clipboard.writeText(binancePayId);
      setPayIdCopiado(true);
      setTimeout(() => setPayIdCopiado(false), 2000);
    } catch {
      // Silencioso
    }
  };

  const limpiarCampos = () => {
    if (vistaPreviaUrl) {
      URL.revokeObjectURL(vistaPreviaUrl);
    }
    setArchivoImagen(null);
    setVistaPreviaUrl('');
    setIdTransaccionBinance('');
    if (referenciaInputArchivo.current) {
      referenciaInputArchivo.current.value = '';
    }
  };

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setErrorLocal('');
    setResultadoPago(null);

    if (modoEntrada === 'CAPTURE_IA' && !archivoImagen) {
      setErrorLocal('Sube, arrastra o pega (Ctrl+V) el capture de tu pago en Binance Pay.');
      return;
    }
    if (modoEntrada === 'ID_MANUAL' && !idTransaccionBinance.trim()) {
      setErrorLocal('Ingresa el ID de orden o transacción de Binance Pay.');
      return;
    }

    const carga = {
      archivoComprobante: modoEntrada === 'CAPTURE_IA' ? archivoImagen : null,
      idTransaccionBinance: modoEntrada === 'ID_MANUAL' ? idTransaccionBinance.trim() : ''
    };

    limpiarCampos();
    setEnviando(true);

    const respuesta = await verificarPagoSuscripcion(carga);
    setResultadoPago(respuesta);
    setEnviando(false);

    if (respuesta?.datos?.exito && alPagoConfirmado) {
      alPagoConfirmado(respuesta.datos);
    }
  };

  if (!abierto) {
    return null;
  }

  const datosVeredicto = resultadoPago?.datos || null;
  const pagoExitoso = datosVeredicto?.exito === true;
  const esAbonoParcial =
    pagoExitoso &&
    (datosVeredicto?.tipoResultado === 'abono_parcial' ||
      Number(datosVeredicto?.mesesActivados || 0) === 0);
  const activoMeses = pagoExitoso && !esAbonoParcial;
  const pagoDuplicado = Boolean(
    !pagoExitoso && (datosVeredicto?.esDuplicado || resultadoPago?.codigoEstado === 409)
  );

  // Refleja inmediatamente el saldo actualizado si acaba de realizarse un abono parcial
  const saldoMostrado =
    pagoExitoso && datosVeredicto?.saldoAcumuladoUsdt !== undefined
      ? Number(datosVeredicto.saldoAcumuladoUsdt)
      : saldoAcumulado;
  const faltanteMostrado =
    pagoExitoso && datosVeredicto?.montoFaltanteUsdt !== undefined
      ? Number(datosVeredicto.montoFaltanteUsdt)
      : montoFaltante;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-suscripcion"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          alCerrar();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-100 sm:p-6">
        {/* Botón cerrar */}
        <button
          ref={botonCerrarRef}
          type="button"
          onClick={alCerrar}
          aria-label="Cerrar ventana de suscripción"
          className="absolute right-3.5 top-3.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Encabezado */}
        <div className="flex items-start gap-3 pr-10">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="titulo-modal-suscripcion"
              className="text-base font-extrabold text-slate-900 dark:text-white sm:text-lg"
            >
              {estaBloqueada
                ? 'Tu Suscripción Ha Vencido'
                : 'Membresía y Saldo en Binance Pay'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Cada {costoMensual} USDT acreditan 1 mes (30 días) acumulados a tu fecha vigente.
            </p>
          </div>
        </div>

        {/* Estado actual de vencimiento */}
        {infoSuscripcion?.fechaVencimientoSuscripcion && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              estaBloqueada
                ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Vencimiento actual:{' '}
                <strong>{formatearFechaHora(infoSuscripcion.fechaVencimientoSuscripcion)}</strong>
              </span>
            </span>
            <span className="font-extrabold uppercase">
              {infoSuscripcion.estadoSuscripcion}
            </span>
          </div>
        )}

        {/* RESPUESTA TRAS VERIFICAR EL PAGO */}
        {datosVeredicto && (
          <div
            role={pagoExitoso ? 'status' : 'alert'}
            aria-live="polite"
            className={`mt-4 rounded-2xl border p-4 text-center ${
              activoMeses
                ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/15'
                : esAbonoParcial
                  ? 'border-sky-300 bg-sky-50 dark:border-amber-500/40 dark:bg-amber-500/15'
                  : pagoDuplicado
                    ? 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/15'
                    : 'border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/15'
            }`}
          >
            <div
              className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full ${
                activoMeses
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300'
                  : esAbonoParcial
                    ? 'bg-sky-100 text-sky-700 dark:bg-amber-500/25 dark:text-amber-300'
                    : pagoDuplicado
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-500/25 dark:text-rose-300'
              }`}
            >
              {pagoExitoso ? (
                <Check className="h-9 w-9 stroke-[3]" aria-hidden="true" />
              ) : (
                <X className="h-9 w-9 stroke-[3]" aria-hidden="true" />
              )}
            </div>

            {activoMeses ? (
              <>
                <span className="inline-block rounded-full bg-emerald-200 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 dark:bg-emerald-500/30 dark:text-emerald-200">
                  Membresía Activada
                </span>
                <h3 className="mt-2 text-base font-black text-emerald-800 dark:text-emerald-300 sm:text-lg">
                  ¡MEMBRESÍA ACTIVADA (+{datosVeredicto.mesesActivados}{' '}
                  {datosVeredicto.mesesActivados === 1 ? 'MES' : 'MESES'} / +
                  {datosVeredicto.diasAgregados} DÍAS)!
                </h3>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  Pago verificado: {formatearDolar(datosVeredicto.montoRecibido)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-800 dark:text-slate-200 sm:text-sm">
                  Se han sumado {datosVeredicto.mesesActivados}{' '}
                  {datosVeredicto.mesesActivados === 1 ? 'mes' : 'meses'} (
                  {datosVeredicto.diasAgregados} días) a tu cuenta empresarial.
                </p>
                {(datosVeredicto.fechaVencimientoSuscripcion ||
                  datosVeredicto.nuevaFechaVencimiento) && (
                  <p className="mt-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    Nueva fecha de vencimiento:{' '}
                    {formatearFechaHora(
                      datosVeredicto.fechaVencimientoSuscripcion ||
                        datosVeredicto.nuevaFechaVencimiento
                    )}
                  </p>
                )}
                {Number(datosVeredicto.saldoAcumuladoUsdt || 0) > 0 && (
                  <p className="mt-2 rounded-lg bg-emerald-100/80 px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
                    Excedente guardado como saldo a favor:{' '}
                    <strong>{formatearDolar(datosVeredicto.saldoAcumuladoUsdt)}</strong> para tu próximo mes.
                  </p>
                )}
                <button
                  type="button"
                  onClick={alCerrar}
                  className="mt-4 inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl bg-amber-400 px-6 py-2 text-sm font-bold text-slate-950 hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
                >
                  Continuar a la Plataforma
                </button>
              </>
            ) : esAbonoParcial ? (
              <>
                <span className="inline-block rounded-full bg-sky-200 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-900 dark:bg-amber-500/30 dark:text-amber-200">
                  Abono Parcial Acreditado
                </span>
                <p className="mt-2 text-xs font-bold leading-relaxed text-slate-900 dark:text-slate-100 sm:text-sm">
                  ¡Abono de {formatearDolar(datosVeredicto.montoRecibido)} acreditado a tu cuenta! Saldo acumulado:{' '}
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {formatearDolar(datosVeredicto.saldoAcumuladoUsdt)}
                  </span>
                  . Te faltan{' '}
                  <span className="text-amber-800 dark:text-amber-300">
                    {formatearDolar(datosVeredicto.montoFaltanteUsdt)}
                  </span>{' '}
                  para completar los {formatearDolar(costoMensual)} y activar tu mes.
                </p>
                <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  Puedes enviar el monto restante ahora mismo usando el formulario de abajo.
                </p>
              </>
            ) : (
              <>
                <h3
                  className={`text-base font-extrabold ${
                    pagoDuplicado
                      ? 'text-amber-900 dark:text-amber-300'
                      : 'text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {pagoDuplicado
                    ? '¡COMPROBANTE DUPLICADO RECHAZADO!'
                    : 'PAGO NO VERIFICADO'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-800 break-words dark:text-slate-200 sm:text-sm">
                  {datosVeredicto.mensaje}
                </p>
              </>
            )}
          </div>
        )}

        {/* ESTADO DE CUENTA (USDT) + DATOS BINANCE PAY + FORMULARIO (permanece visible en abonos parciales) */}
        {!activoMeses && (
          <>
            {/* Bloque Resumen: Estado de Cuenta (USDT) */}
            <section
              aria-label="Estado de cuenta en USDT"
              className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 flex items-center gap-2">
                <Wallet
                  className="h-4 w-4 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Estado de Cuenta (USDT)
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#181a20]">
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Tarifa mensual
                  </p>
                  <p className="mt-0.5 text-xs font-extrabold text-slate-900 dark:text-white">
                    {costoMensual.toFixed(2)} USDT = 1 mes (30 días)
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-[#181a20]">
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Saldo abonado a favor
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-black ${
                      saldoMostrado > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatearDolar(saldoMostrado)}
                  </p>
                </div>

                <div
                  className={`rounded-lg border p-2.5 ${
                    saldoMostrado > 0
                      ? 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/15'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#181a20]'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Pendiente próximo mes
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-black ${
                      saldoMostrado > 0
                        ? 'text-amber-800 dark:text-amber-300'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatearDolar(faltanteMostrado)}
                  </p>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-300">
                <Info
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  Puedes pagar varios meses en una sola transferencia (ej.{' '}
                  <strong>10 USDT = 2 meses</strong>, <strong>1000 USDT = 200 meses</strong>) o hacer abonos parciales que se acumulan hasta completar los{' '}
                  <strong>{costoMensual.toFixed(2)} USDT</strong>.
                </span>
              </p>
            </section>

            {/* Datos de cobro por Binance Pay */}
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 dark:border-amber-500/35 dark:bg-amber-500/10">
              <div className="rounded-xl border border-amber-300/80 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      Binance Pay ID · {nombreReceptor}
                    </p>
                    {binancePayId ? (
                      <code className="mt-0.5 block font-mono text-base font-extrabold text-amber-900 break-all dark:text-amber-300">
                        {binancePayId}
                      </code>
                    ) : (
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Binance Pay ID no disponible</span>
                      </p>
                    )}
                  </div>

                  {binancePayId && (
                    <button
                      type="button"
                      onClick={copiarPayId}
                      aria-label="Copiar Binance Pay ID"
                      className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-900 transition-colors hover:border-amber-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100"
                    >
                      {payIdCopiado ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                          <span>Copiar Pay ID</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Formulario de comprobante */}
            <form onSubmit={manejarEnvio} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => {
                    setModoEntrada('CAPTURE_IA');
                    setErrorLocal('');
                  }}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                    modoEntrada === 'CAPTURE_IA'
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Capture (IA)</span>
                </button>

                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => {
                    setModoEntrada('ID_MANUAL');
                    setErrorLocal('');
                  }}
                  className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                    modoEntrada === 'ID_MANUAL'
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Keyboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>ID de Orden</span>
                </button>
              </div>

              {modoEntrada === 'CAPTURE_IA' ? (
                <div>
                  <label htmlFor="archivo-suscripcion" className="sr-only">
                    Subir capture del pago de suscripción
                  </label>
                  <input
                    id="archivo-suscripcion"
                    ref={referenciaInputArchivo}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
                    onChange={(e) => validarYCargarArchivo(e.target.files?.[0])}
                    className="hidden"
                    disabled={enviando}
                  />

                  {!vistaPreviaUrl ? (
                    <button
                      type="button"
                      disabled={enviando}
                      onClick={() => referenciaInputArchivo.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setArrastrando(true);
                      }}
                      onDragLeave={() => setArrastrando(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setArrastrando(false);
                        validarYCargarArchivo(e.dataTransfer?.files?.[0]);
                      }}
                      className={`flex min-h-[140px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                        arrastrando
                          ? 'border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-500/10'
                          : 'border-slate-300 bg-slate-50 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900'
                      }`}
                    >
                      <UploadCloud
                        className="mb-2 h-7 w-7 text-amber-700 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 sm:text-sm">
                        Sube, arrastra o pega (Ctrl + V) el capture de Binance Pay
                      </span>
                      <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                        <ClipboardPaste className="h-3 w-3" aria-hidden="true" />
                        Lectura automática con Inteligencia Artificial
                      </span>
                    </button>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900">
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
                        <span className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {archivoImagen?.name || 'Comprobante pegado'}
                        </span>
                        <button
                          type="button"
                          disabled={enviando}
                          onClick={() => referenciaInputArchivo.current?.click()}
                          className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100"
                        >
                          Cambiar
                        </button>
                      </div>
                      <div className="flex max-h-[200px] items-center justify-center bg-slate-200/60 p-2 dark:bg-[#080a0d]">
                        <img
                          src={vistaPreviaUrl}
                          alt="Vista previa del comprobante de suscripción"
                          className="max-h-[180px] w-auto max-w-full rounded-lg object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="campo-id-orden-suscripcion"
                    className="mb-1.5 block text-xs font-semibold text-slate-900 dark:text-slate-200"
                  >
                    ID de Orden de Binance Pay
                  </label>
                  <input
                    id="campo-id-orden-suscripcion"
                    type="text"
                    autoComplete="off"
                    value={idTransaccionBinance}
                    onChange={(e) => setIdTransaccionBinance(e.target.value)}
                    disabled={enviando}
                    placeholder="Ej: 294857192837465120"
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                  />
                </div>
              )}

              {errorLocal && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-100 p-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorLocal}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={enviando}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {enviando ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Verificando pago en Binance Pay...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Verificar Pago y Desbloquear Cuenta</span>
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-600 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>Cualquier monto en USDT se acredita con precisión exacta al centavo.</span>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
