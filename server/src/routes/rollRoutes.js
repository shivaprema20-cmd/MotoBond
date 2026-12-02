import { Router } from 'express';
import { listRolls } from '../controllers/rollController.js';

const router = Router();

router.get('/', listRolls);

export default router;
