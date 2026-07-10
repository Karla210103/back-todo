import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import cors from 'cors';

import authRoutes from './routes/auth.routes.js'
import taskRoutes from './routes/task.routes.js'
import mongoose from 'mongoose';

const app= express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/', (req, res) => res.json({ok: true, name: 'Todo API'}));

app.use('/api/auth', authRoutes)
app.use('/api/tasks', taskRoutes)

const {PORT = 4000, MONGODB_URI}= process.env;
mongoose.connect(process.env.MONGODB_URI, {dbName: 'PWA'})
.then(() =>{
    console.log ('Conectado a mongoDB', mongoose.connection.name);
    app.listen(PORT, () => console.log(`Api corriendo correctamente en el ${PORT}`));

})
.catch((err =>{
    console.log('Error al conectar a la base de datos', err);
    process.exit(1);
}));
