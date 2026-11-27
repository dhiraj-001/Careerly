import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as applicationController from './application.controller.js';
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  reapplyApplicationSchema,
  updateApplicationSchema,
  updateApplicationStatusSchema,
} from './application.validation.js';

const router = Router();

router.use(authenticate);

router.get('/statistics', applicationController.statistics);
router.post('/', validate({ body: createApplicationSchema }), applicationController.create);
router.get('/', validate({ query: listApplicationsQuerySchema }), applicationController.list);
router.get('/:id', validate({ params: idParamSchema }), applicationController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateApplicationSchema }),
  applicationController.update
);
router.delete('/:id', validate({ params: idParamSchema }), applicationController.remove);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateApplicationStatusSchema }),
  applicationController.updateStatus
);
router.post(
  '/:id/reapply',
  validate({ params: idParamSchema, body: reapplyApplicationSchema }),
  applicationController.reapply
);

export default router;

