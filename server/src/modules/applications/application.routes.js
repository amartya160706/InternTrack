import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { create, getOne, list, remove, stats, update } from './application.controller.js';

const router = Router();

router.use(requireAuth);
router.post('/', create);
router.get('/', list);
router.get('/stats', stats);
router.get('/:id', getOne);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
