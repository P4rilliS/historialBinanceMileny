import mongoose from 'mongoose';

const esquemaConfiguracionPlataforma = new mongoose.Schema(
  {
    claveUnica: {
      type: String,
      default: 'global',
      unique: true
    },
    binancePayId: {
      type: String,
      default: '58970158',
      trim: true
    },
    nombreReceptorPay: {
      type: String,
      default: '',
      trim: true
    },
    instruccionesPago: {
      type: String,
      default:
        'Envía exactamente 5 USDT mediante Binance Pay al ID indicado y sube el capture o pega el ID de orden para activar tu cuenta al instante.'
    },
    montoMensualUsdt: {
      type: Number,
      default: 5,
      min: 0.01
    },
    diasPruebaGratuita: {
      type: Number,
      default: 3,
      min: 0
    },
    apiKeyBinanceCifrada: {
      type: String,
      default: ''
    },
    secretKeyBinanceCifrada: {
      type: String,
      default: ''
    },
    ultimosDigitosApiBinance: {
      type: String,
      default: ''
    },
    llavesConfiguradas: {
      type: Boolean,
      default: false
    }
  },
  {
    collection: 'configuracion_plataforma',
    timestamps: {
      createdAt: 'fechaCreacion',
      updatedAt: 'fechaActualizacion'
    }
  }
);

const ConfiguracionPlataforma = mongoose.model(
  'ConfiguracionPlataforma',
  esquemaConfiguracionPlataforma
);

export default ConfiguracionPlataforma;
