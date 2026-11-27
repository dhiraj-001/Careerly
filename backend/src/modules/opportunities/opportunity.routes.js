import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as opportunityController from './opportunity.controller.js';
import {
  createOpportunitySchema,
  deadlineWindowQuerySchema,
  listOpportunitiesQuerySchema,
  toggleBookmarkSchema,
  updateOpportunitySchema,
  updateOpportunityStatusSchema,
} from './opportunity.validation.js';

const router = Router();

router.use(authenticate);

router.get(
  '/upcoming-deadlines',
  validate({ query: deadlineWindowQuerySchema }),
  opportunityController.upcomingDeadlines
);
router.get(
  '/overdue-deadlines',
  validate({ query: deadlineWindowQuerySchema }),
  opportunityController.overdueDeadlines
);

router.post('/', validate({ body: createOpportunitySchema }), opportunityController.create);
router.get('/', validate({ query: listOpportunitiesQuerySchema }), opportunityController.list);
router.get('/:id', validate({ params: idParamSchema }), opportunityController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateOpportunitySchema }),
  opportunityController.update
);
router.delete('/:id', validate({ params: idParamSchema }), opportunityController.remove);
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: updateOpportunityStatusSchema }),
  opportunityController.updateStatus
);
router.patch(
  '/:id/bookmark',
  validate({ params: idParamSchema, body: toggleBookmarkSchema }),
  opportunityController.toggleBookmark
);

export default router;

