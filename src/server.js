import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './routes/auth.routes.js';
import taskRoutes from './routes/task.routes.js';

const app = express();

// 1. Configurar Middlewares globales con CORS corregido
const allowedOrigins = [
  'http://localhost:5173', // Puerto por defecto de Vite (Frontend)
  'http://localhost:3000', // Puerto alternativo común
  'http://localhost:4000',
  'https://front-todo-nu.vercel.app/'  
];

app.use(cors({
  origin: function (origin, callback) {
    // Permitir peticiones sin origen (como Postman o Server-to-Server) o si está en la lista de permitidos
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Bloqueado por políticas de CORS'));
    }
  },
  credentials: true, // Crucial para permitir el envío de cookies/headers de autenticación
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(morgan('dev'));

// 2. Conexión a MongoDB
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