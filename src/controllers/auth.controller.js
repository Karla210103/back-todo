import User from "../models/User.js"
import bcrypt from "bcryptjs"; // Corregido a 'bcrypt' por buena práctica
import jwt from "jsonwebtoken";

export async function register(req, res) {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ ok: false, message: 'Todos los campos son obligatorios' });
        }
        
        const exist = await User.findOne({email});
        if (exist) return res.status(409).json({ ok: false, message: "El usuario ya esta registrado" });

        const hash = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hash });
        await user.save();

        // El payload usa 'id', lo cual coincide con tu middleware corregido
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'changeme', { expiresIn: '7d' });
        
        res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
    } catch (e) {
        res.status(500).json({ ok: false, message: 'Error en el servidor', error: e.message });
    }
}

export async function login(req, res) {
    try {
        const { email, password } = req.body;
        
        // 1. Verificar si el usuario existe
        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: "Credenciales Invalidas" });

        // 2. Verificar si la contraseña coincide
        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        
        // ❌ ANTES evaluabas !user de nuevo. ¡AHORA evaluamos si la contraseña fue incorrecta!
        if (!isPasswordCorrect) {
            return res.status(401).json({ message: 'Email o contraseña incorrectos' });
        }

        // 3. Generar Token si todo está bien
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET || 'changeme', { expiresIn: '7d' });
        
        res.json({ token, user: { id: user.id, name: user.name, email: user.email } });

    } catch (e) {
        res.status(500).json({ message: 'Error del servidor al intentar iniciar sesión' });
    }
}

export async function profile(req, res) {
    try {
        // Como tu middleware inyecta req.userId correctamente, esto funcionará perfecto
        const user = await User.findById(req.userId).select('_id name email');
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
        
        res.json({ user });
    } catch (e) {
        res.status(500).json({ message: 'Error al obtener el perfil' });
    }
}