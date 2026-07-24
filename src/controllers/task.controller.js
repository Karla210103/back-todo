//controladores

import Task from "../models/Task.js";

const allowed = ["Pendiente", "En Progreso", "Completada"];

function computeProgress(task) {
  if (task.subtasks && task.subtasks.length > 0) {
    const done = task.subtasks.filter(st => st.completed).length;
    return Math.round((done / task.subtasks.length) * 100);
  }
  return task.progress ?? 0;
}

function withProgress(taskDoc) {
  const obj = taskDoc.toObject();
  obj.progress = computeProgress(taskDoc);
  return obj;
}

export async function list(req, res) {
  const items = await Task.find({ user: req.userId, deleted: false }).sort({ createdAt: -1 });
  res.json({ items: items.map(withProgress) });
}

export async function getOne(req, res) {
  const { id } = req.params;
  const task = await Task.findOne({ _id: id, user: req.userId, deleted: false });
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });
  res.json({ task: withProgress(task) });
}

export async function create(req, res) {
  const { title, description = "", status = "Pendiente", clienteId } = req.body;
  if (!title) return res.status(400).json({ message: "El título es requerido" });

  const task = await Task.create({
    user: req.userId,
    title,
    description,
    status: allowed.includes(status) ? status : "Pendiente",
    clienteId,
  });
  res.status(201).json({ task: withProgress(task) });
}

export async function update(req, res) {
  const { id } = req.params;
  const { title, description, status } = req.body;

  if (status && !allowed.includes(status))
    return res.status(400).json({ message: "Estado inválido" });

  const task = await Task.findOneAndUpdate(
    { _id: id, user: req.userId },
    { title, description, status },
    { new: true }
  );
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });
  res.json({ task: withProgress(task) });
}

export async function remove(req, res) {
  const { id } = req.params;
  const task = await Task.findOneAndUpdate(
    { _id: id, user: req.userId },
    { deleted: true },
    { new: true }
  );
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });
  res.json({ ok: true });
}

// ===== Subtareas =====

export async function addSubtask(req, res) {
  const { id } = req.params;
  const { title, description = "" } = req.body;
  if (!title) return res.status(400).json({ message: "El título de la subtarea es requerido" });

  const task = await Task.findOne({ _id: id, user: req.userId, deleted: false });
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

  task.subtasks.push({ title, description, completed: false });
  await task.save();
  res.status(201).json({ task: withProgress(task) });
}

export async function updateSubtask(req, res) {
  const { id, subtaskId } = req.params;
  const { title, description, completed } = req.body;

  const task = await Task.findOne({ _id: id, user: req.userId, deleted: false });
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

  const sub = task.subtasks.id(subtaskId);
  if (!sub) return res.status(404).json({ message: "Subtarea no encontrada" });

  if (title !== undefined) sub.title = title;
  if (description !== undefined) sub.description = description;
  if (completed !== undefined) sub.completed = completed;

  await task.save();
  res.json({ task: withProgress(task) });
}

export async function removeSubtask(req, res) {
  const { id, subtaskId } = req.params;

  const task = await Task.findOne({ _id: id, user: req.userId, deleted: false });
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

  const sub = task.subtasks.id(subtaskId);
  if (!sub) return res.status(404).json({ message: "Subtarea no encontrada" });
  sub.deleteOne();

  await task.save();
  res.json({ task: withProgress(task) });
}

// ===== Progreso manual (solo si NO hay subtareas) =====

export async function updateProgress(req, res) {
  const { id } = req.params;
  const { progress } = req.body;

  const task = await Task.findOne({ _id: id, user: req.userId, deleted: false });
  if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

  if (task.subtasks.length > 0) {
    return res.status(400).json({ message: "El progreso es automático porque esta tarea tiene subtareas" });
  }
  if (typeof progress !== "number" || progress < 0 || progress > 100) {
    return res.status(400).json({ message: "Progreso inválido (debe ser 0-100)" });
  }

  task.progress = progress;
  await task.save();
  res.json({ task: withProgress(task) });
}

/** ENDPOINT PARA SINCRONIZACIÓN OFFLINE: crea/actualiza por clienteId y devuelve el mapeo */
export async function bulksync(req, res) {
  try {
    const { tasks = [] } = req.body;
    if (!Array.isArray(tasks)) {
      return res.status(400).json({ message: "tasks debe ser array" });
    }

    const clean = tasks
      .filter(t => t && t.clienteId && t.title)
      .map(t => ({
        clienteId: String(t.clienteId),
        title: String(t.title),
        description: t.description ?? "",
        status: allowed.includes(t.status) ? t.status : "Pendiente",
        subtasks: Array.isArray(t.subtasks)
          ? t.subtasks
              .filter(st => st && st.title)
              .map(st => ({
                title: String(st.title),
                description: st.description ?? "",
                completed: !!st.completed,
              }))
          : undefined,
        progress: typeof t.progress === "number" ? t.progress : undefined,
      }));

    if (!clean.length) return res.json({ mapping: [] });

    const ops = clean.map(t => {
      const set = { title: t.title, description: t.description, status: t.status };
      if (t.subtasks !== undefined) set.subtasks = t.subtasks;
      if (t.progress !== undefined) set.progress = t.progress;

      return {
        updateOne: {
          filter: { user: req.userId, clienteId: t.clienteId },
          update: {
            $set: set,
            $setOnInsert: { user: req.userId, clienteId: t.clienteId },
          },
          upsert: true,
        }
      };
    });

    await Task.bulkWrite(ops, { ordered: false });

    const clienteIds = clean.map(t => t.clienteId);
    const docs = await Task.find({ user: req.userId, clienteId: { $in: clienteIds } })
                           .select("_id clienteId");

    const mapping = docs.map(d => ({ clienteId: d.clienteId, serverId: String(d._id) }));
    return res.json({ mapping });
  } catch (err) {
    console.error("bulksync error:", err);
    return res.status(500).json({ message: "Error en bulksync" });
  }
}