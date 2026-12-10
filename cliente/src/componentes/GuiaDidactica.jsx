import {
  Sparkles,
  Database,
  ShieldCheck,
  Lock,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertTriangle
} from 'lucide-react';

const CAPAS_SEGURIDAD = [
  {
    numero: 'Capa 1',
    titulo: 'Lectura Inteligente con Inteligencia Artificial',
    icono: Sparkles,
    color:
      'text-amber-700 bg-amber-100 border-amber-300 dark:text-amber-400 dark:bg-amber-500/15 dark:border-amber-500/30',
    descripcion:
      'Cuando subes o pegas (Ctrl+V) un capture, la Inteligencia Artificial analiza la imagen usando un esquema JSON estricto. Extrae el Order ID de Binance Pay, ID de transferencia interna o TxID sin espacios, junto con el monto, moneda, remitente y nivel de confianza.',
    proteccion: 'Evita errores humanos de tipeo y descarta imágenes que no sean recibos válidos.'
  },
  {
    numero: 'Capa 2',
    titulo: 'Candado Anti-Duplicados en Base de Datos',
    icono: Database,
    color:
      'text-amber-800 bg-amber-100 border-amber-300 dark:text-amber-300 dark:bg-amber-500/10 dark:border-amber-500/30',
    descripcion:
      'Antes de consultar a Binance, el sistema busca el idTransaccion en la colección transacciones (índice único por empresa). Si ya existía, detiene el flujo con HTTP 409, suma +1 en intentosDuplicados y muestra el cobro original.',
    proteccion: 'Neutraliza el fraude más común: clientes reenviando un comprobante real ya usado días atrás.'
  },
  {
    numero: 'Capa 3',
    titulo: 'Validación Directa con la API Oficial de Binance',
    icono: ShieldCheck,
    color:
      'text-emerald-700 bg-emerald-100 border-emerald-300 dark:text-emerald-400 dark:bg-emerald-500/15 dark:border-emerald-500/30',
    descripcion:
      'El backend firma peticiones privadas HMAC-SHA256 con hora sincronizada y consulta primero Binance Pay (verificando que el monto sea positivo, dinero recibido) y luego el historial de Depósitos / Transferencias Internas (exigiendo estado === 1 acreditado).',
    proteccion: 'Hace inútiles los comprobantes editados en Photoshop o generadores falsos.'
  },
  {
    numero: 'Capa 4',
    titulo: 'Auditoría Automática y Registro Blindado',
    icono: Lock,
    color:
      'text-sky-700 bg-sky-100 border-sky-300 dark:text-sky-400 dark:bg-sky-500/15 dark:border-sky-500/30',
    descripcion:
      'Registra el monto oficial acreditado por Binance con estado VERIFICADO y deja constancia informativa si el monto leído por la IA difiere del real, con protección concurrente ante el error 11000.',
    proteccion: 'Detecta diferencias visuales y genera trazabilidad exportable a PDF para tu contabilidad.'
  }
];

export default function GuiaDidactica() {
  return (
    <div className="space-y-6">
      {/* Encabezado introductorio */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
          Arquitectura Antifraude
        </span>
        <h2 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-slate-100 sm:text-2xl">
          ¿Cómo protege Auditoría Binance IA cada cobro?
        </h2>
        <p className="mt-2 max-w-3xl text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
          Una captura de pantalla nunca es prueba suficiente de pago. Esta plataforma utiliza Inteligencia Artificial únicamente para agilizar la lectura del recibo, pero la decisión final siempre proviene de dos fuentes infalsificables: tu Base de Datos y la API oficial firmada de tu cuenta Binance.
        </p>
      </section>

      {/* Las 4 capas de seguridad */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CAPAS_SEGURIDAD.map((capa) => {
          const Icono = capa.icono;
          return (
            <article
              key={capa.numero}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${capa.color}`}
                  >
                    <Icono className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      {capa.numero}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
                      {capa.titulo}
                    </h3>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                  {capa.descripcion}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  ¿Qué frena?{' '}
                </span>
                <span className="text-slate-600 dark:text-slate-400">{capa.proteccion}</span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Guía de configuración segura de API Key de Binance */}
      <section className="rounded-2xl border border-amber-300 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-amber-500/40 dark:bg-[#181a20] dark:shadow-none sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-600 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100 sm:text-lg">
              Permisos Exactos para tu API Key de Binance (Solo Lectura)
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
              Por principio de mínimo privilegio, la clave que guardes en{' '}
              <strong className="text-slate-900 dark:text-slate-200">Configurar APIs</strong>{' '}
              nunca debe poder mover ni operar dinero. Configúrala así en Binance &gt; Gestión de API:
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Permisos permitidos */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Único Permiso Necesario
            </h4>
            <ul className="space-y-2 text-xs text-slate-800 dark:text-slate-200 sm:text-sm">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  <strong>Habilitar Lectura (Enable Reading):</strong> Permite consultar el historial de Binance Pay y depósitos recibidos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>
                  <strong>Restricción de IP (Recomendado):</strong> Vincula únicamente la IP pública de tu servidor para mayor seguridad.
                </span>
              </li>
            </ul>
          </div>

          {/* Permisos prohibidos */}
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-500/30 dark:bg-rose-500/10">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              <XCircle className="h-4 w-4" />
              Permisos que DEBES Dejar Desactivados
            </h4>
            <ul className="space-y-2 text-xs text-slate-800 dark:text-slate-200 sm:text-sm">
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Habilitar Retiros (Enable Withdrawals) — Desactivado.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Trading Spot, Margen o Futuros — Desactivado.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Transferencias Internas o Permisos de Escritura — Desactivado.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-slate-900 dark:text-slate-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="min-w-0 break-words">
            Tus credenciales se cifran con <strong>AES-256-GCM</strong> en el backend y nunca se muestran en texto plano una vez guardadas.
          </p>
        </div>
      </section>
    </div>
  );
}
