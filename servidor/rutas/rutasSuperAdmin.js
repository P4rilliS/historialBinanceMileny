import express from 'express';
import Empresa from '../modelos/Empresa.js';
import Transaccion from '../modelos/Transaccion.js';
import ConfiguracionPlataforma from '../modelos/ConfiguracionPlataforma.js';
import PagoSuscripcion from '../modelos/PagoSuscripcion.js';
import { verificarSesion } from '../intermediarios/verificarSesion.js';
import { verificarSuperAdmin } from '../middlewares/verificarSuperAdmin.js';
import { cifrarTexto, enmascararClave } from '../utilidades/cifrado.js';
import {
  calcularContabilidadAbono,
  calcularMontoFaltanteActual
} from '../utilidades/contabilidadSuscripcion.js';
import {
  construirPerfilPublico,
  sincronizarEstadoEmpresa
} from '../controladores/controladorAutenticacion.js';

const enrutadorSuperAdmin = express.Router();

enrutadorSuperAdmin.use(verificarSesion, verificarSuperAdmin);

const TREINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;
const BINANCE_PAY_ID_POR_DEFECTO = '58970158';

/**
 * Proyecta de forma segura la configuración global sin revelar claves API descifradas.
 */
const proyectarConfiguracionSegura = (configuracion) => ({
  binancePayId: configuracion.binancePayId || BINANCE_PAY_ID_POR_DEFECTO,
  nombreReceptorPay: configuracion.nombreReceptorPay || '',
  instruccionesPago: configuracion.instruccionesPago || '',
  montoMensualUsdt: configuracion.montoMensualUsdt ?? 5,
  diasPruebaGratuita: configuracion.diasPruebaGratuita ?? 3,
  llavesConfiguradas: Boolean(
    configuracion.llavesConfiguradas &&
      configuracion.apiKeyBinanceCifrada &&
      configuracion.secretKeyBinanceCifrada
  ),
  apiKeyEnmascarada: configuracion.ultimosDigitosApiBinance || '',
  fechaActualizacion: configuracion.fechaActualizacion
});

/**
 * GET /api/superadmin/panel
 * Devuelve métricas globales del SaaS, empresas con conteo de auditorías,
 * historial de pagos recibidos en USDT y configuración enmascarada.
 */
enrutadorSuperAdmin.get('/panel', async (_peticion, respuesta) => {
  try {
    let configuracion = await ConfiguracionPlataforma.findOne({ claveUnica: 'global' });
    if (!configuracion) {
      configuracion = await ConfiguracionPlataforma.create({ claveUnica: 'global' });
    }

    const empresasDocs = await Empresa.find().sort({ fechaRegistro: -1 });
    for (const empresaDoc of empresasDocs) {
      await sincronizarEstadoEmpresa(empresaDoc);
    }

    // Conteo de auditorías realizadas por cada empresa
    const conteoAuditoriasCrudo = await Transaccion.aggregate([
      {
        $group: {
          _id: '$empresaId',
          totalAuditorias: { $sum: 1 }
        }
      }
    ]);

    const mapaAuditorias = new Map(
      conteoAuditoriasCrudo.map((item) => [String(item._id), item.totalAuditorias])
    );

    const costoMensualUsdt = Number(configuracion.montoMensualUsdt) || 5;

    const empresas = empresasDocs.map((empresa) => {
      const saldoAcumuladoUsdt = Number((empresa.saldoAcumuladoUsdt || 0).toFixed(2));
      const totalPagadoHistoricoUsdt = Number(
        (empresa.totalPagadoHistoricoUsdt || 0).toFixed(2)
      );
      const montoFaltanteUsdt = calcularMontoFaltanteActual(
        saldoAcumuladoUsdt,
        costoMensualUsdt
      );
      const ahoraMs = Date.now();
      const vencimientoMs = empresa.fechaVencimientoSuscripcion
        ? new Date(empresa.fechaVencimientoSuscripcion).getTime()
        : 0;
      const diasVigentes = Math.max(0, Math.ceil((vencimientoMs - ahoraMs) / (1000 * 60 * 60 * 24)));

      return {
        ...construirPerfilPublico(empresa),
        saldoAcumuladoUsdt,
        totalPagadoHistoricoUsdt,
        costoMensualUsdt,
        montoFaltanteUsdt,
        diasVigentes,
        cantidadAuditorias: mapaAuditorias.get(String(empresa._id)) || 0
      };
    });

    const pagosSuscripcion = await PagoSuscripcion.find()
      .populate('empresaId', 'nombreEmpresa correo')
      .sort({ fechaRegistro: -1 })
      .lean();

    const totalUsdtRecaudado = pagosSuscripcion
      .filter((p) => p.estado === 'aprobado')
      .reduce((acumulado, pago) => acumulado + (Number(pago.montoUsdt) || 0), 0);

    const empresasClientes = empresas.filter((e) => e.rol !== 'superadmin');

    const metricas = {
      totalEmpresas: empresasClientes.length,
      enPrueba: empresasClientes.filter((e) => e.estadoSuscripcion === 'prueba').length,
      activas: empresasClientes.filter((e) => e.estadoSuscripcion === 'activa').length,
      vencidas: empresasClientes.filter((e) => e.estadoSuscripcion === 'vencida').length,
      suspendidas: empresasClientes.filter((e) => e.estadoSuscripcion === 'suspendida').length,
      totalUsdtRecaudado: Number(totalUsdtRecaudado.toFixed(2)),
      cantidadPagosAprobados: pagosSuscripcion.filter((p) => p.estado === 'aprobado').length
    };

    return respuesta.status(200).json({
      exito: true,
      metricas,
      empresas,
      pagosSuscripcion,
      configuracion: proyectarConfiguracionSegura(configuracion)
    });
  } catch (error) {
    console.error('❌ Error en GET /api/superadmin/panel:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo cargar el panel de administración: ${error.message}`
    });
  }
});

/**
 * GET /api/superadmin/pagos
 * Devuelve el historial completo de pagos de mensualidades realizados por las empresas,
 * ordenados del más reciente al más antiguo, con populate de nombreEmpresa y correo.
 */
enrutadorSuperAdmin.get('/pagos', async (_peticion, respuesta) => {
  try {
    const pagos = await PagoSuscripcion.find()
      .populate('empresaId', 'nombreEmpresa correo')
      .sort({ fechaTransaccion: -1, fechaRegistro: -1 })
      .lean();

    const totalUsdtRecaudado = pagos
      .filter((pago) => pago.estado === 'aprobado')
      .reduce((acumulado, pago) => acumulado + (Number(pago.montoUsdt) || 0), 0);

    return respuesta.status(200).json({
      exito: true,
      pagos,
      resumen: {
        totalUsdtRecaudado: Number(totalUsdtRecaudado.toFixed(2)),
        cantidadPagos: pagos.length
      }
    });
  } catch (error) {
    console.error('❌ Error en GET /api/superadmin/pagos:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo obtener el historial de pagos recibidos: ${error.message}`
    });
  }
});

/**
 * POST /api/superadmin/configuracion
 * Guarda Binance Pay ID, receptor, instrucciones, monto mensual, días de prueba
 * y cifra con AES-256-GCM las llaves API del Super Admin.
 */
enrutadorSuperAdmin.post('/configuracion', async (peticion, respuesta) => {
  try {
    const {
      binancePayId,
      nombreReceptorPay,
      instruccionesPago,
      montoMensualUsdt,
      diasPruebaGratuita,
      apiKeyBinance,
      secretKeyBinance
    } = peticion.body || {};

    let configuracion = await ConfiguracionPlataforma.findOne({ claveUnica: 'global' });
    if (!configuracion) {
      configuracion = await ConfiguracionPlataforma.create({ claveUnica: 'global' });
    }

    if (binancePayId !== undefined) {
      configuracion.binancePayId = String(binancePayId).trim();
    }
    if (nombreReceptorPay !== undefined) {
      configuracion.nombreReceptorPay = String(nombreReceptorPay).trim();
    }
    if (instruccionesPago !== undefined) {
      configuracion.instruccionesPago = String(instruccionesPago).trim();
    }

    if (montoMensualUsdt !== undefined && String(montoMensualUsdt).trim() !== '') {
      const montoNum = Number(montoMensualUsdt);
      if (!Number.isFinite(montoNum) || montoNum <= 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'El monto mensual en USDT debe ser un número mayor a 0.'
        });
      }
      configuracion.montoMensualUsdt = montoNum;
    }

    if (diasPruebaGratuita !== undefined && String(diasPruebaGratuita).trim() !== '') {
      const diasNum = parseInt(String(diasPruebaGratuita), 10);
      if (!Number.isFinite(diasNum) || diasNum < 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Los días de prueba gratuita deben ser un número entero mayor o igual a 0.'
        });
      }
      configuracion.diasPruebaGratuita = diasNum;
    }

    const apiKeyLimpia = String(apiKeyBinance || '').trim();
    const secretKeyLimpia = String(secretKeyBinance || '').trim();

    if (apiKeyLimpia || secretKeyLimpia) {
      if (!apiKeyLimpia || !secretKeyLimpia) {
        return respuesta.status(400).json({
          exito: false,
          mensaje:
            'Para configurar o actualizar tus llaves de cobro debes ingresar tanto la API Key como la Secret Key de Binance.'
        });
      }

      configuracion.apiKeyBinanceCifrada = cifrarTexto(apiKeyLimpia);
      configuracion.secretKeyBinanceCifrada = cifrarTexto(secretKeyLimpia);
      configuracion.ultimosDigitosApiBinance = enmascararClave(apiKeyLimpia);
      configuracion.llavesConfiguradas = true;
    }

    await configuracion.save();

    return respuesta.status(200).json({
      exito: true,
      mensaje: 'Configuración global de cobros y llaves guardada correctamente.',
      configuracion: proyectarConfiguracionSegura(configuracion)
    });
  } catch (error) {
    console.error('❌ Error en POST /api/superadmin/configuracion:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo guardar la configuración: ${error.message}`
    });
  }
});

/**
 * PATCH /api/superadmin/empresas/:id/suscripcion
 * Permite al Super Admin extender +30 días, asignar fecha exacta, activar o suspender una empresa.
 */
enrutadorSuperAdmin.patch('/empresas/:id/suscripcion', async (peticion, respuesta) => {
  try {
    const empresa = await Empresa.findById(peticion.params.id);
    if (!empresa) {
      return respuesta.status(404).json({
        exito: false,
        mensaje: 'No se encontró la empresa solicitada.'
      });
    }

    if (empresa.rol === 'superadmin') {
      return respuesta.status(400).json({
        exito: false,
        mensaje: 'No se puede suspender ni alterar la suscripción de una cuenta Super Admin.'
      });
    }

    const { accion, fechaVencimientoSuscripcion, estadoSuscripcion, montoUsdt } =
      peticion.body || {};

    if (accion === 'abonar_saldo') {
      const montoNumerico = Number(String(montoUsdt ?? '').replace(',', '.'));
      if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
        return respuesta.status(400).json({
          exito: false,
          mensaje: 'Ingresa un monto válido en USDT mayor a 0 para registrar el abono.'
        });
      }

      let configuracion = await ConfiguracionPlataforma.findOne({ claveUnica: 'global' }).lean();
      const costoMensualUsdt = Number(configuracion?.montoMensualUsdt) || 5;

      const contabilidad = calcularContabilidadAbono({
        saldoPrevioUsdt: empresa.saldoAcumuladoUsdt || 0,
        totalPagadoHistoricoPrevioUsdt: empresa.totalPagadoHistoricoUsdt || 0,
        montoRecibidoUsdt: montoNumerico,
        costoMensualUsdt,
        fechaVencimientoActual: empresa.fechaVencimientoSuscripcion
      });

      const idManualUnico = `ABONO-ADMIN-${Date.now()}-${String(empresa._id).slice(-6)}`;

      const pagoRegistrado = await PagoSuscripcion.create({
        empresaId: empresa._id,
        idTransaccionBinance: idManualUnico,
        montoUsdt: contabilidad.montoRecibidoUsdt,
        moneda: 'USDT',
        fechaTransaccion: new Date(),
        tipoMovimiento: contabilidad.tipoMovimiento,
        mesesActivados: contabilidad.mesesActivados,
        diasAgregados: contabilidad.diasAgregados,
        saldoPrevioUsdt: contabilidad.saldoPrevioUsdt,
        saldoRestanteUsdt: contabilidad.nuevoSaldoAcumuladoUsdt,
        montoFaltanteUsdt: contabilidad.montoFaltanteUsdt,
        estado: 'aprobado',
        datosVerificacion: {
          origen: 'ABONO_MANUAL_SUPERADMIN'
        }
      });

      empresa.saldoAcumuladoUsdt = contabilidad.nuevoSaldoAcumuladoUsdt;
      empresa.totalPagadoHistoricoUsdt = contabilidad.nuevoTotalPagadoHistoricoUsdt;

      if (contabilidad.mesesActivados >= 1) {
        empresa.estadoSuscripcion = 'activa';
        empresa.fechaVencimientoSuscripcion = contabilidad.nuevaFechaVencimiento;
      }

      await empresa.save();

      const resumenTexto =
        contabilidad.mesesActivados >= 1
          ? `Se abonaron $${contabilidad.montoRecibidoUsdt.toFixed(2)} USDT a ${empresa.nombreEmpresa}: +${contabilidad.mesesActivados} mes(es) (${contabilidad.diasAgregados} días) y saldo a favor de $${contabilidad.nuevoSaldoAcumuladoUsdt.toFixed(2)} USDT.`
          : `Abono parcial de $${contabilidad.montoRecibidoUsdt.toFixed(2)} USDT acreditado a ${empresa.nombreEmpresa}. Saldo acumulado: $${contabilidad.nuevoSaldoAcumuladoUsdt.toFixed(2)} USDT (faltan $${contabilidad.montoFaltanteUsdt.toFixed(2)} USDT).`;

      return respuesta.status(200).json({
        exito: true,
        mensaje: resumenTexto,
        contabilidad,
        pago: pagoRegistrado,
        empresa: construirPerfilPublico(empresa)
      });
    } else if (accion === 'extender_30_dias') {
      const baseTiempo = Math.max(
        Date.now(),
        empresa.fechaVencimientoSuscripcion
          ? new Date(empresa.fechaVencimientoSuscripcion).getTime()
          : 0
      );
      empresa.fechaVencimientoSuscripcion = new Date(baseTiempo + TREINTA_DIAS_MS);
      empresa.estadoSuscripcion = 'activa';
    } else if (accion === 'suspender') {
      empresa.estadoSuscripcion = 'suspendida';
    } else if (accion === 'activar') {
      empresa.estadoSuscripcion = 'activa';
      if (
        !empresa.fechaVencimientoSuscripcion ||
        new Date(empresa.fechaVencimientoSuscripcion) <= new Date()
      ) {
        empresa.fechaVencimientoSuscripcion = new Date(Date.now() + TREINTA_DIAS_MS);
      }
    } else {
      if (fechaVencimientoSuscripcion) {
        const fechaParseada = new Date(fechaVencimientoSuscripcion);
        if (Number.isNaN(fechaParseada.getTime())) {
          return respuesta.status(400).json({
            exito: false,
            mensaje: 'La fecha de vencimiento proporcionada no es válida.'
          });
        }
        empresa.fechaVencimientoSuscripcion = fechaParseada;
      }

      if (
        estadoSuscripcion &&
        ['prueba', 'activa', 'vencida', 'suspendida'].includes(estadoSuscripcion)
      ) {
        empresa.estadoSuscripcion = estadoSuscripcion;
      }
    }

    await empresa.save();

    return respuesta.status(200).json({
      exito: true,
      mensaje: `Suscripción actualizada correctamente para ${empresa.nombreEmpresa}.`,
      empresa: construirPerfilPublico(empresa)
    });
  } catch (error) {
    console.error('❌ Error en PATCH /api/superadmin/empresas/:id/suscripcion:', error);
    return respuesta.status(500).json({
      exito: false,
      mensaje: `No se pudo actualizar la suscripción de la empresa: ${error.message}`
    });
  }
});

export default enrutadorSuperAdmin;
