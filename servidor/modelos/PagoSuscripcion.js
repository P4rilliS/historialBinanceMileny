import mongoose from 'mongoose';

const esquemaPagoSuscripcion = new mongoose.Schema(
  {
    empresaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Empresa',
      required: [true, 'La empresa asociada al pago es obligatoria'],
      index: true
    },
    idTransaccionBinance: {
      type: String,
      required: [true, 'El ID de transacción de Binance Pay es obligatorio'],
      unique: true,
      trim: true,
      index: true
    },
    montoUsdt: {
      type: Number,
      required: [true, 'El monto en USDT es obligatorio']
    },
    moneda: {
      type: String,
      default: 'USDT',
      uppercase: true,
      trim: true
    },
    fechaTransaccion: {
      type: Date,
      default: Date.now
    },
    tipoMovimiento: {
      type: String,
      enum: ['activacion_meses', 'abono_parcial', 'activacion_con_saldo_previo'],
      default: 'activacion_meses'
    },
    mesesActivados: {
      type: Number,
      default: 0
    },
    diasAgregados: {
      type: Number,
      default: 0
    },
    saldoPrevioUsdt: {
      type: Number,
      default: 0
    },
    saldoRestanteUsdt: {
      type: Number,
      default: 0
    },
    montoFaltanteUsdt: {
      type: Number,
      default: 0
    },
    estado: {
      type: String,
      enum: ['aprobado', 'rechazado'],
      default: 'aprobado'
    },
    datosVerificacion: {
      type: Object,
      default: null
    }
  },
  {
    collection: 'pagos_suscripcion',
    timestamps: {
      createdAt: 'fechaRegistro',
      updatedAt: 'fechaActualizacion'
    }
  }
);

const PagoSuscripcion = mongoose.model('PagoSuscripcion', esquemaPagoSuscripcion);

export default PagoSuscripcion;
