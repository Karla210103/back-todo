import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  list, create, update, remove, bulksync,
  getOne, addSubtask, updateSubtask, removeSubtask, updateProgress
} from "../controllers/task.controller.js";

const router = Router();

router.use(auth);

router.get('/', list);
router.post('/', create);
router.post('/bulksync', bulksync);
router.get('/:id', getOne);
router.put('/:id', update);
router.delete('/:id', remove);

router.post('/:id/subtasks', addSubtask);
router.put('/:id/subtasks/:subtaskId', updateSubtask);
router.delete('/:id/subtasks/:subtaskId', removeSubtask);
router.patch('/:id/progress', updateProgress);

export default router;