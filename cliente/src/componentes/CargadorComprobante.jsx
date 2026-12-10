import { useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Keyboard,
  UploadCloud,
  ClipboardPaste,
  ShieldCheck,
  Loader2,
  AlertCircle
} from 'lucide-react';

const TAMANO_MAXIMO_BYTES = 8 * 1024 * 1024; // 8 MB

export default function CargadorComprobante({
  procesando,
  alEnviarAuditoria
}) {
  const [modoEntrada, setModoEntrada] = useState('CAPTURE_IA'); // 'CAPTURE_IA' | 'ID_MANUAL'
  const [archivoImagen, setArchivoImagen] = useState(null);
  const [vistaPreviaUrl, setVistaPreviaUrl] = useState('');
  const [idManual, setIdManual] = useState('');
  const [arrastrando, setArrastrando] = useState(false);
  const [errorLocal, setErrorLocal] = useState('');
  const [avisoPegado, setAvisoPegado] = useState(false);

  const referenciaInputArchivo = useRef(null);

  // Crea y libera automáticamente la URL temporal de vista previa cuando cambia la imagen
  useEffect(() => {
    if (!archivoImagen) {
      setVistaPreviaUrl('');
      return undefined;
    }
    const nuevaUrl = URL.createObjectURL(archivoImagen);
    setVistaPreviaUrl(nuevaUrl);

    return () => {
      URL.revokeObjectURL(nuevaUrl);
    };
  }, [archivoImagen]);

  const cargarArchivoValidado = (archivo, origenPegado = false) => {
    setErrorLocal('');

    if (!archivo) return;

    if (!archivo.type.startsWith('image/')) {
      setErrorLocal('El archivo seleccionado no es una imagen válida (usa PNG, JPG o WEBP).');
      return;
    }

    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      setErrorLocal('La imagen excede el tamaño máximo permitido de 8 MB.');
      return;
    }

    setArchivoImagen(archivo);
    if (origenPegado) {
      setAvisoPegado(true);
      setTimeout(() => setAvisoPegado(false), 2500);
    }
  };

  // Extrae imagen desde eventos de portapapeles (Ctrl+V)
  const procesarEventoPortapapeles = (evento) => {
    if (modoEntrada !== 'CAPTURE_IA' || procesando) return;

    const elementos = evento.clipboardData?.items;
    if (!elementos) return;

    for (const elemento of elementos) {
      if (elemento.type.startsWith('image/')) {
        const archivoPegado = elemento.getAsFile();
        if (archivoPegado) {
          evento.preventDefault();
          cargarArchivoValidado(archivoPegado, true);
          return;
        }
      }
    }
  };

  // Permite pegar con Ctrl+V desde cualquier parte de la pestaña en modo Capture IA
  useEffect(() => {
    const escucharPegadoGlobal = (evento) => {
      const etiquetaActiva = document.activeElement?.tagName;
      if (etiquetaActiva === 'INPUT' || etiquetaActiva === 'TEXTAREA') {
        const tieneImagen = Array.from(evento.clipboardData?.items || []).some((item) =>
          item.type.startsWith('image/')
        );
        if (!tieneImagen) return;
      }
      procesarEventoPortapapeles(evento);
    };

    window.addEventListener('paste', escucharPegadoGlobal);
    return () => window.removeEventListener('paste', escucharPegadoGlobal);
  });

  const manejarCambioArchivo = (evento) => {
    const archivo = evento.target.files?.[0];
    if (archivo) {
      cargarArchivoValidado(archivo);
    }
  };

  const manejarSoltar = (evento) => {
    evento.preventDefault();
    setArrastrando(false);
    if (procesando) return;

    const archivo = evento.dataTransfer?.files?.[0];
    if (archivo) {
      cargarArchivoValidado(archivo);
    }
  };

  const manejarEnvio = (evento) => {
    evento.preventDefault();
    setErrorLocal('');

    if (modoEntrada === 'CAPTURE_IA' && !archivoImagen) {
      setErrorLocal('Sube, arrastra o pega (Ctrl+V) el capture del comprobante antes de verificar.');
      return;
    }

    if (modoEntrada === 'ID_MANUAL' && !idManual.trim()) {
      setErrorLocal('Ingresa el Order ID de Binance Pay, ID interno o TxID a auditar.');
      return;
    }

    const datosEnvio = {
      modoEntrada,
      archivoComprobante: modoEntrada === 'CAPTURE_IA' ? archivoImagen : null,
      idManual: modoEntrada === 'ID_MANUAL' ? idManual.trim() : ''
    };

    // Envía los datos actuales y limpia inmediatamente todos los campos del formulario
    alEnviarAuditoria(datosEnvio);

    if (vistaPreviaUrl) {
      URL.revokeObjectURL(vistaPreviaUrl);
    }
    setArchivoImagen(null);
    setVistaPreviaUrl('');
    setAvisoPegado(false);
    if (referenciaInputArchivo.current) {
      referenciaInputArchivo.current.value = '';
    }
    setIdManual('');
  };

  return (
    <section
      onPaste={procesarEventoPortapapeles}
      className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-1">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg">
          Auditar Nuevo Comprobante
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
          Elige entre analizar un capture automáticamente con Inteligencia Artificial o consultar un ID de forma directa.
        </p>
      </div>

      {/* Selector de modo */}
      <div className="mb-5 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1.5 transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900 min-[380px]:grid-cols-2">
        <button
          type="button"
          disabled={procesando}
          onClick={() => {
            setModoEntrada('CAPTURE_IA');
            setErrorLocal('');
          }}
          className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all sm:text-sm ${
            modoEntrada === 'CAPTURE_IA'
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#181a20] dark:hover:text-slate-100'
          }`}
        >
          <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Subir Capture (IA)</span>
        </button>

        <button
          type="button"
          disabled={procesando}
          onClick={() => {
            setModoEntrada('ID_MANUAL');
            setErrorLocal('');
          }}
          className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:text-sm ${
            modoEntrada === 'ID_MANUAL'
              ? 'bg-amber-400 text-slate-950 shadow-sm'
              : 'text-slate-700 hover:bg-white hover:text-slate-950 dark:text-slate-300 dark:hover:bg-[#181a20] dark:hover:text-slate-100'
          }`}
        >
          <Keyboard className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>ID Manual</span>
        </button>
      </div>

      <form onSubmit={manejarEnvio} className="space-y-4">
        {modoEntrada === 'CAPTURE_IA' ? (
          <div>
            <label htmlFor="archivo-comprobante" className="sr-only">
              Seleccionar imagen del comprobante de pago
            </label>
            <input
              id="archivo-comprobante"
              ref={referenciaInputArchivo}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
              onChange={manejarCambioArchivo}
              className="hidden"
              disabled={procesando}
            />

            {!vistaPreviaUrl ? (
              <button
                type="button"
                disabled={procesando}
                onClick={() => referenciaInputArchivo.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={manejarSoltar}
                className={`flex min-h-[210px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60 ${
                  arrastrando
                    ? 'border-amber-500 bg-amber-50 dark:border-amber-400 dark:bg-amber-500/10'
                    : 'border-slate-300 bg-slate-50 hover:border-amber-500 hover:bg-amber-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-amber-500/60 dark:hover:bg-slate-900/80'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Haz clic o arrastra el capture del pago aquí
                </span>
                <span className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  También puedes pegar directamente desde el portapapeles
                </span>
                <span className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/20 dark:text-amber-300">
                    <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                    Ctrl + V habilitado
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-300">
                    PNG, JPG, WEBP · Máx. 8 MB
                  </span>
                </span>
              </button>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={manejarSoltar}
                className={`overflow-hidden rounded-xl border bg-slate-50 transition-colors dark:bg-slate-900 ${
                  arrastrando
                    ? 'border-amber-500 dark:border-amber-400'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {archivoImagen?.name || 'Comprobante desde portapapeles'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      {((archivoImagen?.size || 0) / 1024).toFixed(1)} KB
                      {avisoPegado ? ' · Pegado desde portapapeles' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={procesando}
                    onClick={() => referenciaInputArchivo.current?.click()}
                    className="min-h-[38px] cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 dark:border-slate-700 dark:bg-[#181a20] dark:text-slate-100 dark:hover:border-amber-500/60"
                  >
                    Cambiar
                  </button>
                </div>
                <div className="flex max-h-[320px] items-center justify-center bg-slate-200/70 p-3 dark:bg-[#080a0d]">
                  <img
                    src={vistaPreviaUrl}
                    alt="Vista previa del comprobante de pago"
                    className="max-h-[290px] w-auto max-w-full rounded-lg object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label
              htmlFor="campo-id-manual"
              className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              ID de Transacción (Order ID, ID Interno o TxID)
            </label>
            <input
              id="campo-id-manual"
              type="text"
              autoComplete="off"
              value={idManual}
              onChange={(e) => setIdManual(e.target.value)}
              disabled={procesando}
              placeholder="Ej: 294857192837465120 o hash TxID"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
            />
            <p className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-400">
              Ideal si el cliente envió el número de orden en texto plano o si deseas auditar un hash directamente.
            </p>
          </div>
        )}

        {/* Mensaje de error de validación local */}
        {errorLocal && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-100 p-3 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-400"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">{errorLocal}</span>
          </div>
        )}

        {/* Botón principal de verificación (>= 46px) */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={procesando}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-all hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {procesando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Ejecutando Auditoría...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Verificar Pago</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
