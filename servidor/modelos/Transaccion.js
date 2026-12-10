import mongoose from 'mongoose';

const esquemaTransaccion = new mongoose.Schema(
  {
    empresaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Empresa',
      required: [true, 'El identificador de la empresa es obligatorio'],
      index: true
    },
    idTransaccion: {
      type: String,
      required: [true, 'El identificador de transacción es obligatorio'],
      trim: true,
      index: true
    },
    origenVerificacion: {
      type: String,
      enum: ['CAPTURE_IA', 'ID_MANUAL'],
      required: true
    },
    tipoOperacionBinance: {
      type: String,
      enum: ['BINANCE_PAY', 'TRANSFERENCIA_INTERNA', 'DEPOSITO_RED', 'NO_IDENTIFICADO'],
      default: 'NO_IDENTIFICADO'
    },
    monto: {
      type: Number,
      required: [true, 'El monto de la transacción es obligatorio']
    },
    moneda: {
      type: String,
      default: 'USDT',
      uppercase: true,
      trim: true
    },
    remitente: {
      type: String,
      default: 'No especificado',
      trim: true
    },
    fechaComprobante: {
      type: String,
      default: ''
    },
    estado: {
      type: String,
      enum: ['VERIFICADO', 'MONTO_DISCREPANTE'],
      required: true,
      default: 'VERIFICADO'
    },
    intentosDuplicados: {
      type: Number,
      default: 0
    },
    datosCrudosIA: {
      type: Object,
      default: null
    },
    datosCrudosBinance: {
      type: Object,
      default: null
    },
    observaciones: {
      type: String,
      default: ''
    }
  },
  {
    collection: 'transacciones',
    timestamps: {
      createdAt: 'fechaRegistro',
      updatedAt: 'fechaActualizacion'
    }
  }
);

// Índice único compuesto para aislar el bloqueo anti-duplicados por cada empresa
esquemaTransaccion.index({ empresaId: 1, idTransaccion: 1 }, { unique: true });

const Transaccion = mongoose.model('Transaccion', esquemaTransaccion);

export default Transaccion;
