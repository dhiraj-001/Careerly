import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as examController from './exam.controller.js';
import {
  createExamSchema,
  listExamsQuerySchema,
  upcomingExamsQuerySchema,
  updateExamSchema,
} from './exam.validation.js';

const router = Router();

router.use(authenticate);

router.get('/upcoming', validate({ query: upcomingExamsQuerySchema }), examController.upcoming);
router.post('/', validate({ body: createExamSchema }), examController.create);
router.get('/', validate({ query: listExamsQuerySchema }), examController.list);
router.get('/:id', validate({ params: idParamSchema }), examController.getOne);
router.patch('/:id', validate({ params: idParamSchema, body: updateExamSchema }), examController.update);
router.delete('/:id', validate({ params: idParamSchema }), examController.remove);

export default router;

