import mongoose from 'mongoose';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

/**
 * Conecta la aplicación con la base de datos MongoDB utilizando Mongoose
 * y asegura la migración limpia al índice compuesto multiempresa.
 */
export const conectarBaseDatos = async () => {
  const uriMongo = process.env.URI_MONGODB;

  if (!uriMongo) {
    throw new Error('La variable de entorno URI_MONGODB no está definida en servidor/.env');
  }

  try {
    await mongoose.connect(uriMongo, {
      serverSelectionTimeoutMS: 10000
    });
    console.log('✅ Conexión exitosa a MongoDB (modo multiempresa: empresas y transacciones)');

    // Si existía un índice único individual heredado en idTransaccion, se elimina
    // para que impere el índice compuesto único { empresaId: 1, idTransaccion: 1 }.
    try {
      const coleccionTransacciones = mongoose.connection.db.collection('transacciones');
      const indicesExistentes = await coleccionTransacciones.indexes();
      const indiceUnicoAntiguo = indicesExistentes.find(
        (indice) => indice.name === 'idTransaccion_1' && indice.unique === true
      );
      if (indiceUnicoAntiguo) {
        await coleccionTransacciones.dropIndex('idTransaccion_1');
        console.log('🔄 Índice único heredado idTransaccion_1 migrado a índice compuesto por empresa.');
      }
    } catch {
      // Si la colección aún no existe en MongoDB, se creará con los índices del modelo al insertar
    }
  } catch (error) {
    console.error('❌ Error al conectar con MongoDB:', error.message);
    throw error;
  }
};

/**
 * Devuelve una descripción legible del estado actual de conexión con MongoDB.
 */
export const obtenerEstadoBaseDatos = () => {
  const estados = {
    0: 'DESCONECTADO',
    1: 'CONECTADO',
    2: 'CONECTANDO',
    3: 'DESCONECTANDO'
  };
  return estados[mongoose.connection.readyState] || 'DESCONOCIDO';
};
