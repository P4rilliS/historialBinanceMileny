import mongoose from 'mongoose';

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
