import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.routes.js';
import taskRoutes from './routes/task.routes.js';

const app = express();

// 1. Configurar Middlewares globales primero que todo
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// 2. Conexión a MongoDB (Sin envolver el app.listen dentro del .then para evitar retrasos en las funciones de Vercel)
mongoose.connect(process.env.MONGODB_URI, { dbName: 'PWA' })
  .then(() => console.log('Conectado a mongoDB:', mongoose.connection.name))
  .catch(err => console.log('Error al conectar a la base de datos:', err));

// 3. Rutas de la API
app.get('/', (req, res) => res.json({ ok: true, name: 'Todo API' }));
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

// 4. Servidor local
const PORT = process.env.PORT || 4000;
if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => console.log(`Api corriendo localmente en el puerto ${PORT}`));
}

// 5. Exportación obligatoria para Vercel Serverless
export default app;