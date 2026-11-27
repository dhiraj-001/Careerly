import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as interviewController from './interview.controller.js';
import {
  createInterviewSchema,
  listInterviewsQuerySchema,
  upcomingInterviewsQuerySchema,
  updateInterviewSchema,
} from './interview.validation.js';

const router = Router();

router.use(authenticate);

router.get(
  '/upcoming',
  validate({ query: upcomingInterviewsQuerySchema }),
  interviewController.upcoming
);
router.post('/', validate({ body: createInterviewSchema }), interviewController.create);
router.get('/', validate({ query: listInterviewsQuerySchema }), interviewController.list);
router.get('/:id', validate({ params: idParamSchema }), interviewController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateInterviewSchema }),
  interviewController.update
);
router.delete('/:id', validate({ params: idParamSchema }), interviewController.remove);

export default router;

