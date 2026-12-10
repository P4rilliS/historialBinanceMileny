import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Search,
  RefreshCw,
  FileText,
  DollarSign,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Calendar,
  FilterX,
  Loader2,
  Inbox
} from 'lucide-react';
import { obtenerHistorialPagos } from '../servicios/apiPagos.js';
import { usarSesion } from '../contexto/ContextoSesion.jsx';
import {
  formatearMonto,
  formatearFechaHora,
  etiquetaTipoOperacion,
  etiquetaOrigenVerificacion
} from '../utilidades/formato.js';

const FILTROS_INICIALES = {
  busqueda: '',
  estado: 'TODOS',
  fechaInicio: '',
  fechaFin: ''
};

export default function HistorialReportes({ contadorRecarga }) {
  const { empresa } = usarSesion();

  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [transacciones, setTransacciones] = useState([]);
  const [resumen, setResumen] = useState({
    totalVerificado: 0,
    cantidadVerificados: 0,
    intentosDuplicadosBloqueados: 0
  });
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');

  const cargarHistorial = async (filtrosActuales = filtros) => {
    setCargando(true);
    setErrorCarga('');

    try {
      const respuesta = await obtenerHistorialPagos(filtrosActuales);
      setTransacciones(respuesta.transacciones || []);
      setResumen(
        respuesta.resumen || {
          totalVerificado: 0,
          cantidadVerificados: 0,
          intentosDuplicadosBloqueados: 0
        }
      );
    } catch (error) {
      setErrorCarga(
        error?.response?.data?.mensaje ||
          'No se pudo obtener el historial desde el servidor. Verifica que el backend esté activo.'
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarHistorial(filtros);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contadorRecarga]);

  const manejarAplicarFiltros = (evento) => {
    evento.preventDefault();
    cargarHistorial(filtros);
  };

  const manejarLimpiarFiltros = () => {
    setFiltros(FILTROS_INICIALES);
    cargarHistorial(FILTROS_INICIALES);
  };

  /**
   * Genera y descarga un reporte corporativo en PDF horizontal (A4)
   * con encabezado empresarial, KPIs ejecutivos, tabla estructurada y paginación automática.
   */
  const exportarPDF = () => {
    if (transacciones.length === 0) return;

    const documento = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    const anchoPagina = documento.internal.pageSize.getWidth();
    const altoPagina = documento.internal.pageSize.getHeight();
    const margenHorizontal = 14;
    const anchoUtil = anchoPagina - margenHorizontal * 2;
    const marcadorTotalPaginas = '{total_pages_count_string}';

    const nombreEmpresa = empresa?.nombreEmpresa || 'Empresa Registrada';
    const fechaGeneracion = formatearFechaHora(new Date());

    // Construcción legible de los filtros aplicados
    const partesFiltros = [];
    if (filtros.estado && filtros.estado !== 'TODOS') {
      partesFiltros.push(`Estado: ${filtros.estado}`);
    } else {
      partesFiltros.push('Estado: Todos');
    }
    if (filtros.busqueda?.trim()) {
      partesFiltros.push(`Búsqueda: "${filtros.busqueda.trim()}"`);
    }
    if (filtros.fechaInicio || filtros.fechaFin) {
      const desde = filtros.fechaInicio || 'Inicio';
      const hasta = filtros.fechaFin || 'Hoy';
      partesFiltros.push(`Rango: ${desde} a ${hasta}`);
    }
    const textoFiltros = partesFiltros.join('  |  ');

    // 1. Encabezado corporativo (#181a20 con acento ámbar #f59e0b)
    documento.setFillColor(24, 26, 32);
    documento.rect(0, 0, anchoPagina, 31, 'F');

    documento.setFillColor(245, 158, 11);
    documento.rect(0, 31, anchoPagina, 2.2, 'F');

    documento.setFont('helvetica', 'bold');
    documento.setFontSize(8);
    documento.setTextColor(245, 158, 11);
    documento.text('AUDITORÍA BINANCE IA  ·  REPORTE EJECUTIVO', margenHorizontal, 9.5);

    documento.setFont('helvetica', 'bold');
    documento.setFontSize(14.5);
    documento.setTextColor(255, 255, 255);
    documento.text('REPORTE DE AUDITORÍA DE PAGOS — BINANCE', margenHorizontal, 17.5);

    documento.setFont('helvetica', 'normal');
    documento.setFontSize(9.5);
    documento.setTextColor(220, 224, 230);
    documento.text(`Empresa: ${nombreEmpresa}`, margenHorizontal, 25);

    documento.setFont('helvetica', 'normal');
    documento.setFontSize(8.5);
    documento.setTextColor(234, 236, 239);
    documento.text(`Generado: ${fechaGeneracion}`, anchoPagina - margenHorizontal, 14, {
      align: 'right'
    });

    documento.setFontSize(8);
    documento.setTextColor(183, 189, 198);
    const textoFiltrosAjustado =
      textoFiltros.length > 72 ? `${textoFiltros.slice(0, 69)}...` : textoFiltros;
    documento.text(`Filtros: ${textoFiltrosAjustado}`, anchoPagina - margenHorizontal, 21.5, {
      align: 'right'
    });

    // 2. Bloque de Resumen Ejecutivo (3 cajas KPI alineadas horizontalmente)
    const separacionCajas = 6;
    const anchoCaja = (anchoUtil - separacionCajas * 2) / 3;
    const posicionYKpi = 39;
    const altoCaja = 21;

    const tarjetasKpi = [
      {
        titulo: 'TOTAL RECAUDADO VERIFICADO',
        valor: formatearMonto(resumen.totalVerificado, 'USDT'),
        colorAcento: [245, 158, 11],
        colorValor: [24, 26, 32]
      },
      {
        titulo: 'CANTIDAD DE PAGOS APROBADOS',
        valor: String(resumen.cantidadVerificados ?? 0),
        colorAcento: [16, 185, 129],
        colorValor: [5, 150, 105]
      },
      {
        titulo: 'INTENTOS DUPLICADOS BLOQUEADOS',
        valor: String(resumen.intentosDuplicadosBloqueados ?? 0),
        colorAcento: [217, 119, 6],
        colorValor: [180, 83, 9]
      }
    ];

    tarjetasKpi.forEach((tarjeta, indice) => {
      const posicionX = margenHorizontal + indice * (anchoCaja + separacionCajas);

      documento.setFillColor(248, 250, 252);
      documento.setDrawColor(226, 232, 240);
      documento.setLineWidth(0.3);
      documento.roundedRect(posicionX, posicionYKpi, anchoCaja, altoCaja, 2.2, 2.2, 'FD');

      documento.setFillColor(...tarjeta.colorAcento);
      documento.rect(posicionX, posicionYKpi + 2.5, 2.2, altoCaja - 5, 'F');

      documento.setFont('helvetica', 'bold');
      documento.setFontSize(7.5);
      documento.setTextColor(100, 116, 139);
      documento.text(tarjeta.titulo, posicionX + 6, posicionYKpi + 7.5);

      documento.setFont('helvetica', 'bold');
      documento.setFontSize(13);
      documento.setTextColor(...tarjeta.colorValor);
      documento.text(tarjeta.valor, posicionX + 6, posicionYKpi + 16);
    });

    // 3. Tabla estructurada con autoTable y pie de página automático
    const filasTabla = transacciones.map((registro, indice) => [
      String(indice + 1),
      registro.idTransaccion || '—',
      registro.estado === 'VERIFICADO' ? 'VERIFICADO' : 'MONTO_DISCREPANTE',
      formatearMonto(registro.monto, registro.moneda),
      etiquetaTipoOperacion(registro.tipoOperacionBinance),
      registro.remitente || 'No especificado',
      String(registro.intentosDuplicados ?? 0),
      formatearFechaHora(registro.fechaRegistro)
    ]);

    autoTable(documento, {
      startY: 66,
      margin: { left: margenHorizontal, right: margenHorizontal, bottom: 18 },
      head: [
        [
          '#',
          'ID de Transacción',
          'Estado',
          'Monto',
          'Canal Binance',
          'Remitente',
          'Duplicados',
          'Fecha Registro'
        ]
      ],
      body: filasTabla,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        cellPadding: 2.8,
        valign: 'middle'
      },
      headStyles: {
        fillColor: [24, 26, 32],
        textColor: [245, 158, 11],
        fontStyle: 'bold',
        fontSize: 8.2,
        cellPadding: 3.2
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      columnStyles: {
        0: { cellWidth: 11, halign: 'center' },
        1: { cellWidth: 74, overflow: 'linebreak', font: 'courier', fontSize: 7.4 },
        2: { cellWidth: 31, halign: 'center', fontStyle: 'bold' },
        3: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
        4: { cellWidth: 32 },
        5: { cellWidth: 39, overflow: 'linebreak' },
        6: { cellWidth: 19, halign: 'center' },
        7: { cellWidth: 35 }
      },
      didParseCell: (datosCelda) => {
        if (datosCelda.section === 'body' && datosCelda.column.index === 2) {
          if (datosCelda.cell.raw === 'VERIFICADO') {
            datosCelda.cell.styles.textColor = [5, 150, 105];
          } else {
            datosCelda.cell.styles.textColor = [217, 119, 6];
          }
        }
      },
      didDrawPage: (datosPagina) => {
        const yLineaPie = altoPagina - 12;
        const yTextoPie = altoPagina - 7.2;

        documento.setDrawColor(226, 232, 240);
        documento.setLineWidth(0.3);
        documento.line(margenHorizontal, yLineaPie, anchoPagina - margenHorizontal, yLineaPie);

        documento.setFont('helvetica', 'normal');
        documento.setFontSize(8);
        documento.setTextColor(100, 116, 139);
        documento.text(
          'Documento generado por Auditoría Binance IA',
          margenHorizontal,
          yTextoPie
        );

        documento.text(
          `Página ${datosPagina.pageNumber} de ${marcadorTotalPaginas}`,
          anchoPagina - margenHorizontal,
          yTextoPie,
          { align: 'right' }
        );
      }
    });

    if (typeof documento.putTotalPages === 'function') {
      documento.putTotalPages(marcadorTotalPaginas);
    }

    const fechaArchivo = new Date().toISOString().slice(0, 10);
    documento.save(`reporte_auditoria_binance_${fechaArchivo}.pdf`);
  };

  return (
    <div className="space-y-5">
      {/* 3 Tarjetas KPI superiores */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Total Recaudado Verificado
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-400">
              <DollarSign className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            {formatearMonto(resumen.totalVerificado, 'USDT')}
          </p>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Suma de pagos aprobados en el rango filtrado
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Pagos Aprobados
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-emerald-700 dark:text-emerald-400 sm:text-2xl">
            {resumen.cantidadVerificados ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Operaciones confirmadas con estado VERIFICADO
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Intentos Duplicados Frenados
            </span>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-amber-700 dark:text-amber-400 sm:text-2xl">
            {resumen.intentosDuplicadosBloqueados ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
            Reintentos de comprobantes repetidos bloqueados por la Base de Datos
          </p>
        </article>
      </section>

      {/* Panel de filtros y acciones */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
        <form onSubmit={manejarAplicarFiltros} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Búsqueda por ID o remitente */}
            <div className="min-w-0">
              <label
                htmlFor="filtro-busqueda"
                className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Buscar por ID o Remitente
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <input
                  id="filtro-busqueda"
                  type="text"
                  autoComplete="off"
                  value={filtros.busqueda}
                  onChange={(e) =>
                    setFiltros((previo) => ({ ...previo, busqueda: e.target.value }))
                  }
                  placeholder="Order ID, TxID o nombre..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-500 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-400"
                />
              </div>
            </div>

            {/* Estado */}
            <div className="min-w-0">
              <label
                htmlFor="filtro-estado"
                className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                Estado de Auditoría
              </label>
              <select
                id="filtro-estado"
                value={filtros.estado}
                onChange={(e) =>
                  setFiltros((previo) => ({ ...previo, estado: e.target.value }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="TODOS">Todos los estados</option>
                <option value="VERIFICADO">Verificado</option>
              </select>
            </div>

            {/* Fecha inicio */}
            <div className="min-w-0">
              <label
                htmlFor="filtro-fecha-inicio"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Desde</span>
              </label>
              <input
                id="filtro-fecha-inicio"
                type="date"
                value={filtros.fechaInicio}
                onChange={(e) =>
                  setFiltros((previo) => ({ ...previo, fechaInicio: e.target.value }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {/* Fecha fin */}
            <div className="min-w-0">
              <label
                htmlFor="filtro-fecha-fin"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-400"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Hasta</span>
              </label>
              <input
                id="filtro-fecha-fin"
                type="date"
                value={filtros.fechaFin}
                onChange={(e) =>
                  setFiltros((previo) => ({ ...previo, fechaFin: e.target.value }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 transition-colors focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Botones de acción responsivos */}
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 min-[420px]:flex-row">
              <button
                type="submit"
                disabled={cargando}
                className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-500 sm:text-sm"
              >
                <Search className="h-4 w-4" />
                <span>Aplicar Filtros</span>
              </button>

              <button
                type="button"
                disabled={cargando}
                onClick={manejarLimpiarFiltros}
                className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:text-sm"
              >
                <FilterX className="h-4 w-4" />
                <span>Limpiar</span>
              </button>
            </div>

            <div className="flex flex-col gap-2 min-[420px]:flex-row">
              <button
                type="button"
                disabled={cargando}
                onClick={() => cargarHistorial(filtros)}
                className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-amber-500/60 sm:text-sm"
              >
                <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>

              <button
                type="button"
                disabled={cargando || transacciones.length === 0}
                onClick={exportarPDF}
                className="flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-100 px-4 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-amber-500/45 dark:bg-amber-500/20 dark:text-amber-300 dark:hover:bg-amber-500/30 sm:text-sm"
              >
                <FileText className="h-4 w-4" />
                <span>Exportar PDF</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Mensaje de error si falla la consulta */}
      {errorCarga && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-xl border border-rose-300 bg-rose-100 p-4 text-xs font-medium text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200 sm:text-sm"
        >
          {errorCarga}
        </div>
      )}

      {/* Contenido del historial: Cargando / Vacío / Tarjetas móviles + Tabla escritorio */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors duration-300 dark:border-slate-800 dark:bg-[#181a20] dark:shadow-none sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
            Registro Auditado de Transacciones
          </h3>
          <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {transacciones.length} registro{transacciones.length === 1 ? '' : 's'}
          </span>
        </div>

        {cargando ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-amber-500 dark:text-amber-400" />
            <span>Consultando transacciones en la Base de Datos...</span>
          </div>
        ) : transacciones.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-center">
            <Inbox className="h-10 w-10 text-slate-400 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No hay transacciones registradas con estos filtros
            </p>
            <p className="max-w-sm text-xs text-slate-600 dark:text-slate-400">
              Verifica un pago en la pestaña principal o ajusta el rango de fechas para visualizar resultados.
            </p>
          </div>
        ) : (
          <>
            {/* Vista MÓVIL (< 768px): Tarjetas apiladas sin desbordamiento */}
            <div className="space-y-3 md:hidden">
              {transacciones.map((registro) => {
                const verificado = registro.estado === 'VERIFICADO';
                return (
                  <article
                    key={registro._id || registro.idTransaccion}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 transition-colors hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          verificado
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {verificado ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        {verificado ? 'VERIFICADO' : 'DISCREPANTE'}
                      </span>

                      <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                        {formatearMonto(registro.monto, registro.moneda)}
                      </span>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">ID de Transacción</p>
                      <p className="font-mono text-xs font-semibold text-amber-700 break-all dark:text-amber-400">
                        {registro.idTransaccion}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">Remitente</p>
                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {registro.remitente || 'No especificado'}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">Operación</p>
                        <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {etiquetaTipoOperacion(registro.tipoOperacionBinance)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                      <span>{etiquetaOrigenVerificacion(registro.origenVerificacion)}</span>
                      <span
                        className={
                          (registro.intentosDuplicados || 0) > 0
                            ? 'font-bold text-amber-700 dark:text-amber-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }
                      >
                        Duplicados: {registro.intentosDuplicados ?? 0}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-500">
                      {formatearFechaHora(registro.fechaRegistro)}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Vista ESCRITORIO (>= 768px): Tabla completa */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 md:block">
              <table className="w-full border-collapse text-left text-xs lg:text-sm">
                <thead className="bg-slate-100 dark:bg-slate-900/80">
                  <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-3 py-3 font-semibold">Fecha Registro</th>
                    <th className="px-3 py-3 font-semibold">ID Transacción</th>
                    <th className="px-3 py-3 font-semibold">Monto</th>
                    <th className="px-3 py-3 font-semibold">Canal / Origen</th>
                    <th className="px-3 py-3 font-semibold">Remitente</th>
                    <th className="px-3 py-3 font-semibold text-center">Duplicados</th>
                    <th className="px-3 py-3 font-semibold text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {transacciones.map((registro) => {
                    const verificado = registro.estado === 'VERIFICADO';
                    return (
                      <tr
                        key={registro._id || registro.idTransaccion}
                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                          {formatearFechaHora(registro.fechaRegistro)}
                        </td>
                        <td className="max-w-[240px] px-3 py-3.5">
                          <span className="font-mono text-xs font-semibold text-amber-700 break-all dark:text-amber-400">
                            {registro.idTransaccion}
                          </span>
                          {registro.observaciones && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-400">
                              {registro.observaciones}
                            </p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                          {formatearMonto(registro.monto, registro.moneda)}
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {etiquetaTipoOperacion(registro.tipoOperacionBinance)}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400">
                            {etiquetaOrigenVerificacion(registro.origenVerificacion)}
                          </p>
                        </td>
                        <td className="max-w-[180px] px-3 py-3.5 text-slate-800 break-words dark:text-slate-200">
                          {registro.remitente || 'No especificado'}
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <span
                            className={`inline-flex min-w-[28px] items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold ${
                              (registro.intentosDuplicados || 0) > 0
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {registro.intentosDuplicados ?? 0}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              verificado
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            }`}
                          >
                            {verificado ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                            {verificado ? 'VERIFICADO' : 'DISCREPANTE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
