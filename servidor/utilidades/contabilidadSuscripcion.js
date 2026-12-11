const UN_DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Calcula cuánto falta para completar el próximo mes dado un saldo acumulado actual y el costo mensual.
 */
export const calcularMontoFaltanteActual = (saldoAcumuladoUsdt = 0, costoMensualUsdt = 5) => {
  const costoMesCentavos = Math.max(1, Math.round(Number(costoMensualUsdt || 5) * 100));
  const saldoCentavos = Math.max(0, Math.round(Number(saldoAcumuladoUsdt || 0) * 100));
  const sobrante = saldoCentavos % costoMesCentavos;

  if (sobrante > 0) {
    return Number(((costoMesCentavos - sobrante) / 100).toFixed(2));
  }
  return Number((costoMesCentavos / 100).toFixed(2));
};

/**
 * Ejecuta el cálculo contable proporcional exacto en centavos enteros para evitar
 * imprecisiones de punto flotante en JavaScript.
 *
 * @param {{
 *   saldoPrevioUsdt: number,
 *   totalPagadoHistoricoPrevioUsdt?: number,
 *   montoRecibidoUsdt: number,
 *   costoMensualUsdt?: number,
 *   fechaVencimientoActual?: Date | string | null
 * }} entrada
 */
export const calcularContabilidadAbono = ({
  saldoPrevioUsdt = 0,
  totalPagadoHistoricoPrevioUsdt = 0,
  montoRecibidoUsdt,
  costoMensualUsdt = 5,
  fechaVencimientoActual = null
}) => {
  const centavosPrevios = Math.max(0, Math.round(Number(saldoPrevioUsdt || 0) * 100));
  const centavosHistoricoPrevio = Math.max(
    0,
    Math.round(Number(totalPagadoHistoricoPrevioUsdt || 0) * 100)
  );
  const centavosRecibidos = Math.round(Number(montoRecibidoUsdt) * 100);
  const costoMesCentavos = Math.max(1, Math.round(Number(costoMensualUsdt || 5) * 100));

  const centavosTotales = centavosPrevios + centavosRecibidos;
  const mesesActivados = Math.floor(centavosTotales / costoMesCentavos);
  const diasAgregados = mesesActivados * 30;
  const centavosSobrantes = centavosTotales % costoMesCentavos;

  const saldoPrevioNormalizado = Number((centavosPrevios / 100).toFixed(2));
  const montoRecibidoNormalizado = Number((centavosRecibidos / 100).toFixed(2));
  const nuevoSaldoAcumuladoUsdt = Number((centavosSobrantes / 100).toFixed(2));
  const nuevoTotalPagadoHistoricoUsdt = Number(
    ((centavosHistoricoPrevio + centavosRecibidos) / 100).toFixed(2)
  );

  const montoFaltanteUsdt =
    centavosSobrantes > 0
      ? Number(((costoMesCentavos - centavosSobrantes) / 100).toFixed(2))
      : Number((costoMesCentavos / 100).toFixed(2));

  let tipoMovimiento = 'abono_parcial';
  if (mesesActivados >= 1) {
    tipoMovimiento = centavosPrevios > 0 ? 'activacion_con_saldo_previo' : 'activacion_meses';
  }

  let nuevaFechaVencimiento = fechaVencimientoActual ? new Date(fechaVencimientoActual) : null;
  if (mesesActivados >= 1) {
    const tiempoVencimientoActual = fechaVencimientoActual
      ? new Date(fechaVencimientoActual).getTime()
      : 0;
    const baseTiempo = Math.max(
      Date.now(),
      Number.isFinite(tiempoVencimientoActual) ? tiempoVencimientoActual : 0
    );
    nuevaFechaVencimiento = new Date(baseTiempo + diasAgregados * UN_DIA_MS);
  }

  return {
    costoMensualUsdt: Number((costoMesCentavos / 100).toFixed(2)),
    saldoPrevioUsdt: saldoPrevioNormalizado,
    montoRecibidoUsdt: montoRecibidoNormalizado,
    mesesActivados,
    diasAgregados,
    nuevoSaldoAcumuladoUsdt,
    nuevoTotalPagadoHistoricoUsdt,
    montoFaltanteUsdt,
    tipoMovimiento,
    nuevaFechaVencimiento
  };
};
