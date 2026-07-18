import mongoose from "mongoose";

const subtaskSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: "" },
        completed: { type: Boolean, default: false },
    },
    { timestamps: true }
);

const taskSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, default: "" },
        status: {
            type: String,
            enum: ['Pendiente', 'En Progreso', 'Completada'], // alineado con el controller
            default: 'Pendiente',
        },
        clienteId: { type: String },
        subtasks: { type: [subtaskSchema], default: [] },
        progress: { type: Number, min: 0, max: 100, default: 0 }, // solo se usa si no hay subtareas
        deleted: { type: Boolean, default: false },
    },
    { timestamps: true }
);

export default mongoose.model('Task', taskSchema);