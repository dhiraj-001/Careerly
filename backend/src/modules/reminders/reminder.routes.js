import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as reminderController from './reminder.controller.js';
import {
  createReminderSchema,
  listRemindersQuerySchema,
  reminderWindowQuerySchema,
  updateReminderSchema,
} from './reminder.validation.js';

const router = Router();

router.use(authenticate);

router.get('/upcoming', validate({ query: reminderWindowQuerySchema }), reminderController.upcoming);
router.get('/overdue', validate({ query: reminderWindowQuerySchema }), reminderController.overdue);

router.post('/', validate({ body: createReminderSchema }), reminderController.create);
router.get('/', validate({ query: listRemindersQuerySchema }), reminderController.list);
router.get('/:id', validate({ params: idParamSchema }), reminderController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateReminderSchema }),
  reminderController.update
);
router.delete('/:id', validate({ params: idParamSchema }), reminderController.remove);
router.patch('/:id/complete', validate({ params: idParamSchema }), reminderController.complete);
router.patch('/:id/dismiss', validate({ params: idParamSchema }), reminderController.dismiss);

export default router;

