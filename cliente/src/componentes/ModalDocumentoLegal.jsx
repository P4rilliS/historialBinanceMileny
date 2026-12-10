import { useEffect, useRef } from 'react';
import { X, Shield, FileText, Cookie } from 'lucide-react';

const DOCUMENTOS_LEGALES = {
  privacidad: {
    titulo: 'Política de Privacidad',
    actualizacion: 'Última actualización: Diciembre 2026',
    icono: Shield,
    secciones: [
      {
        subtitulo: '1. Datos empresariales tratados',
        parrafos: [
          'Auditoría Binance IA recopila únicamente la información necesaria para operar cuentas empresariales aisladas: nombre de la empresa, correo electrónico administrativo, contraseña protegida mediante hash bcryptjs y los registros de transacciones auditadas (ID de operación, monto acreditado, moneda, remitente visible, canal Binance y fecha de registro).'
        ]
      },
      {
        subtitulo: '2. Procesamiento en memoria de comprobantes con Inteligencia Artificial',
        parrafos: [
          'Las imágenes o capturas de comprobantes que subes o pegas para verificación se reciben exclusivamente en memoria RAM del servidor (sin almacenamiento permanente en disco) y se envían cifradas por HTTPS al motor de Inteligencia Artificial únicamente para extraer datos estructurados (ID de transacción, monto y confianza visual). Una vez concluido el análisis, el buffer binario de la imagen se descarta inmediatamente.'
        ]
      },
      {
        subtitulo: '3. Cifrado AES-256-GCM de credenciales API',
        parrafos: [
          'Las API Keys y Secret Keys de Binance (y cualquier clave opcional de Inteligencia Artificial) que configure cada empresa se cifran en el servidor mediante el algoritmo autenticado AES-256-GCM con vector de inicialización aleatorio antes de persistirse en la Base de Datos. Las claves descifradas solo existen temporalmente en memoria durante la firma HMAC-SHA256 de la verificación y jamás se devuelven al navegador.'
        ]
      },
      {
        subtitulo: '4. Derechos de acceso, rectificación y eliminación',
        parrafos: [
          'Cada empresa conserva el control total sobre sus datos y credenciales. Puedes rotar tus claves API en cualquier momento desde "Configurar APIs", exportar tu historial en formato PDF o solicitar la eliminación completa de tu cuenta empresarial y registros asociados.'
        ]
      }
    ]
  },
  terminos: {
    titulo: 'Términos y Condiciones de Uso',
    actualizacion: 'Última actualización: Diciembre 2026',
    icono: FileText,
    secciones: [
      {
        subtitulo: '1. Objeto y uso permitido',
        parrafos: [
          'Auditoría Binance IA es una herramienta de apoyo administrativo diseñada para que empresas verifiquen cobros recibidos en su propia cuenta de Binance, bloqueen reutilización de comprobantes duplicados y generen reportes internos en PDF. Queda prohibido utilizar la plataforma para actividades ilícitas o intentar vulnerar el aislamiento multiempresa.'
        ]
      },
      {
        subtitulo: '2. Responsabilidad sobre API Keys de Solo Lectura',
        parrafos: [
          'La plataforma nunca solicita ni requiere permisos para operar, retirar ni transferir fondos. Es responsabilidad exclusiva de cada empresa generar sus claves en Binance con únicamente el permiso "Habilitar Lectura (Enable Reading)" activado y configurar restricciones de IP fija cuando corresponda.'
        ]
      },
      {
        subtitulo: '3. Naturaleza informativa y disponibilidad del servicio',
        parrafos: [
          'La validación final depende de la respuesta en tiempo real de la API oficial de Binance, el motor de Inteligencia Artificial y la Base de Datos en la nube. Aunque aplicamos sincronización horaria automática y tolerancia ante latencia, el servicio puede experimentar interrupciones temporales por mantenimiento o indisponibilidad de terceros proveedores.'
        ]
      },
      {
        subtitulo: '4. Propiedad y confidencialidad',
        parrafos: [
          'Cada empresa es titular exclusiva de su historial de cobros auditados. El acceso está protegido mediante tokens JWT firmados e índices compuestos aislados por empresa en base de datos.'
        ]
      }
    ]
  },
  cookies: {
    titulo: 'Política de Cookies y Almacenamiento Local',
    actualizacion: 'Última actualización: Diciembre 2026',
    icono: Cookie,
    secciones: [
      {
        subtitulo: '1. Almacenamiento técnico estrictamente necesario',
        parrafos: [
          'Para funcionar correctamente sin rastreo invasivo, Auditoría Binance IA utiliza el almacenamiento local del navegador (localStorage) únicamente para guardar elementos esenciales: el token JWT de tu sesión activa ("auditoria_binance_token"), el perfil público básico de la empresa ("auditoria_binance_empresa"), tu preferencia de Modo Claro/Oscuro ("tema_auditoria_binance") y tu elección de consentimiento ("consentimiento_cookies_auditoria").'
        ]
      },
      {
        subtitulo: '2. Ausencia de cookies publicitarias',
        parrafos: [
          'Esta plataforma no utiliza cookies publicitarias, píxeles de remarketing ni perfiles comerciales de terceros. Tampoco activa scripts de analíticas de seguimiento si eliges la opción "Solo esenciales".'
        ]
      },
      {
        subtitulo: '3. Gestión y modificación de preferencias',
        parrafos: [
          'Puedes cambiar tu decisión en cualquier momento pulsando el botón "Preferencias de Cookies" disponible en el pie de página, o limpiando el almacenamiento local desde la configuración de tu navegador.'
        ]
      }
    ]
  }
};

export default function ModalDocumentoLegal({ documentoId, alCerrar }) {
  const elementoPrevioRef = useRef(null);
  const botonCerrarRef = useRef(null);

  const documento = documentoId ? DOCUMENTOS_LEGALES[documentoId] : null;

  useEffect(() => {
    if (!documento) return undefined;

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
  }, [documento, alCerrar]);

  if (!documento) {
    return null;
  }

  const IconoDocumento = documento.icono;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-documento-legal"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          alCerrar();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm sm:p-4"
    >
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:text-slate-100">
        {/* Cabecera fija del modal legal */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-400">
              <IconoDocumento className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="titulo-documento-legal"
                className="truncate text-base font-extrabold text-slate-900 dark:text-slate-100 sm:text-lg"
              >
                {documento.titulo}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {documento.actualizacion}
              </p>
            </div>
          </div>

          <button
            ref={botonCerrarRef}
            type="button"
            onClick={alCerrar}
            aria-label={`Cerrar ${documento.titulo}`}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-xs leading-relaxed sm:px-6 sm:text-sm">
          {documento.secciones.map((seccion) => (
            <section key={seccion.subtitulo} className="space-y-2">
              <h3 className="font-bold text-slate-900 dark:text-slate-100">
                {seccion.subtitulo}
              </h3>
              {seccion.parrafos.map((parrafo, indice) => (
                <p key={indice} className="text-slate-700 dark:text-slate-300">
                  {parrafo}
                </p>
              ))}
            </section>
          ))}
        </div>

        {/* Pie del modal */}
        <div className="border-t border-slate-200 px-5 py-3.5 dark:border-slate-800 sm:px-6">
          <button
            type="button"
            onClick={alCerrar}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:ml-auto sm:w-auto sm:px-6"
          >
            Cerrar Documento
          </button>
        </div>
      </div>
    </div>
  );
}
