import { useEffect, useState } from 'react';
import {
  DollarSign,
  Receipt,
  Search,
  RefreshCw,
  Loader2,
  Inbox,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { obtenerPagosSuperAdmin } from '../servicios/apiPagos.js';
import { formatearFechaHora, formatearMonto } from '../utilidades/formato.js';

export default function HistorialPagosSuperAdmin() {
  const [pagos, setPagos] = useState([]);
  const [resumen, setResumen] = useState({
    totalUsdtRecaudado: 0,
    cantidadPagos: 0
  });
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const cargarPagos = async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      const datos = await obtenerPagosSuperAdmin();
      setPagos(datos.pagos || []);
      setResumen(
        datos.resumen || {
          totalUsdtRecaudado: 0,
          cantidadPagos: 0
        }
      );
    } catch (error) {
      setErrorCarga(
        error?.response?.data?.mensaje ||
          'No se pudo obtener el historial de pagos de suscripciones.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarPagos();
  }, []);

  const pagosFiltrados = pagos.filter((pago) => {
    if (!busqueda.trim()) return true;
    const termino = busqueda.trim().toLowerCase();
    return (
      pago.empresaId?.nombreEmpresa?.toLowerCase().includes(termino) ||
      pago.empresaId?.correo?.toLowerCase().includes(termino) ||
      pago.idTransaccionBinance?.toLowerCase().includes(termino)
    );
  });

  const totalFiltrado = pagosFiltrados
    .filter((p) => p.estado === 'aprobado')
    .reduce((acc, p) => acc + (Number(p.montoUsdt) || 0), 0);

  return (
    <div className="space-y-5">
      {/* Totalizadores superiores */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        <article className="rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-sm transition-colors duration-300 dark:border-amber-500/40 dark:bg-amber-500/10 dark:shadow-none sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
              Total Recaudado en Membresías (USDT)
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-amber-900 dark:bg-amber-500/25 dark:text-amber-300">
              <DollarSign className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {formatearMonto(busqueda.trim() ? totalFiltrado : resumen.totalUsdtRecaudado, 'USDT')}
          </p>
          <p className="mt-1 text-[11px] text-slate-700 dark:text-slate-300">
            {busqueda.trim()
              ? 'Suma filtrada de pagos confirmados por Binance Pay'
              : 'Suma histórica de mensualidades confirmadas por Binance Pay'}
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Pagos de Clientes Confirmados
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black tracking-tight text-emerald-700 dark:text-emerald-400 sm:text-3xl">
            {busqueda.trim() ? pagosFiltrados.length : resumen.cantidadPagos ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Renovaciones automáticas de +30 días acreditadas en la Base de Datos
          </p>
        </article>
      </section>

      {/* Buscador y actualizar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <label htmlFor="admin-buscar-pagos" className="sr-only">
              Buscar por empresa, correo o ID de orden de Binance Pay
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
            <input
              id="admin-buscar-pagos"
              type="text"
              autoComplete="off"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por empresa, correo o ID de transacción Binance Pay..."
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
            />
          </div>

          <button
            type="button"
            disabled={cargando}
            onClick={cargarPagos}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 transition-colors hover:border-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Actualizar</span>
          </button>
        </div>
      </section>

      {errorCarga && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-rose-300 bg-rose-100 p-4 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200 sm:text-sm"
        >
          {errorCarga}
        </div>
      )}

      {/* Listado de pagos de clientes */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
            Historial de Pagos de Mensualidades Recibidos
          </h2>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {pagosFiltrados.length} registro{pagosFiltrados.length === 1 ? '' : 's'}
          </span>
        </div>

        {cargando ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Consultando pagos de clientes en la Base de Datos...</span>
          </div>
        ) : pagosFiltrados.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center">
            <Inbox className="h-10 w-10 text-slate-400 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No hay pagos de suscripciones registrados
            </p>
            <p className="max-w-sm text-xs text-slate-600 dark:text-slate-400">
              Cuando tus clientes envíen su pago de 5 USDT por Binance Pay y lo verifiquen, aparecerá aquí al instante.
            </p>
          </div>
        ) : (
          <>
            {/* Vista MÓVIL (< 768px): Tarjetas apiladas */}
            <div className="space-y-3 md:hidden">
              {pagosFiltrados.map((pago) => (
                <article
                  key={pago._id}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {pago.empresaId?.nombreEmpresa || 'Empresa eliminada'}
                      </h3>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                        {pago.empresaId?.correo || 'Sin correo'}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-black text-emerald-700 dark:text-emerald-400">
                      {formatearMonto(pago.montoUsdt, pago.moneda || 'USDT')}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      ID de Transacción Binance Pay
                    </p>
                    <p className="font-mono text-xs font-semibold text-amber-800 break-all dark:text-amber-400">
                      {pago.idTransaccionBinance}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[11px] dark:border-slate-800">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      +{pago.diasAgregados ?? 30} días acreditados
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                      <Calendar className="h-3 w-3" aria-hidden="true" />
                      {formatearFechaHora(pago.fechaTransaccion || pago.fechaRegistro)}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {/* Vista ESCRITORIO (>= 768px): Tabla completa */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 md:block">
              <table className="w-full border-collapse text-left text-xs lg:text-sm">
                <thead className="bg-slate-100 dark:bg-slate-900/80">
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-3 py-3 font-semibold">Fecha y Hora</th>
                    <th className="px-3 py-3 font-semibold">Cliente / Empresa</th>
                    <th className="px-3 py-3 font-semibold">ID Transacción Binance Pay</th>
                    <th className="px-3 py-3 font-semibold text-right">Monto Pagado</th>
                    <th className="px-3 py-3 font-semibold text-center">Días Acreditados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {pagosFiltrados.map((pago) => (
                    <tr
                      key={pago._id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                        {formatearFechaHora(pago.fechaTransaccion || pago.fechaRegistro)}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {pago.empresaId?.nombreEmpresa || 'Empresa eliminada'}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {pago.empresaId?.correo || 'Sin correo'}
                        </p>
                      </td>
                      <td className="max-w-[260px] px-3 py-3.5 font-mono text-xs font-semibold text-amber-800 break-all dark:text-amber-400">
                        {pago.idTransaccionBinance}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-right font-black text-emerald-700 dark:text-emerald-400">
                        {formatearMonto(pago.montoUsdt, pago.moneda || 'USDT')}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          +{pago.diasAgregados ?? 30} días
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
