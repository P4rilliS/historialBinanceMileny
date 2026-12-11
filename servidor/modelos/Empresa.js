import mongoose from 'mongoose';

const TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000;

const esquemaEmpresa = new mongoose.Schema(
  {
    nombreEmpresa: {
      type: String,
      required: [true, 'El nombre de la empresa es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre de la empresa debe tener al menos 2 caracteres'],
      maxlength: [120, 'El nombre de la empresa no puede superar los 120 caracteres']
    },
    correo: {
      type: String,
      required: [true, 'El correo electrónico es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    contrasenaHash: {
      type: String,
      required: [true, 'La contraseña encriptada es obligatoria']
    },
    rol: {
      type: String,
      enum: ['superadmin', 'empresa'],
      default: 'empresa'
    },
    estadoSuscripcion: {
      type: String,
      enum: ['prueba', 'activa', 'vencida', 'suspendida'],
      default: 'prueba'
    },
    fechaVencimientoSuscripcion: {
      type: Date,
      default: () => new Date(Date.now() + TRES_DIAS_MS)
    },
    diasPruebaOtorgados: {
      type: Number,
      default: 3
    },
    saldoAcumuladoUsdt: {
      type: Number,
      default: 0,
      min: 0
    },
    totalPagadoHistoricoUsdt: {
      type: Number,
      default: 0,
      min: 0
    },
    claveApiBinanceCifrada: {
      type: String,
      default: ''
    },
    secretoApiBinanceCifrado: {
      type: String,
      default: ''
    },
    claveApiGeminiCifrada: {
      type: String,
      default: ''
    },
    ultimosDigitosBinance: {
      type: String,
      default: ''
    }
  },
  {
    collection: 'empresas',
    timestamps: {
      createdAt: 'fechaRegistro',
      updatedAt: 'fechaActualizacion'
    }
  }
);

const Empresa = mongoose.model('Empresa', esquemaEmpresa);

export default Empresa;
