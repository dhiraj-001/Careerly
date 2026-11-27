import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as watchlistController from './watchlist.controller.js';
import {
  createWatchSchema,
  listWatchesQuerySchema,
  markWatchCheckedSchema,
  updateWatchSchema,
} from './watchlist.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createWatchSchema }), watchlistController.create);
router.get('/', validate({ query: listWatchesQuerySchema }), watchlistController.list);
router.get('/:id', validate({ params: idParamSchema }), watchlistController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateWatchSchema }),
  watchlistController.update
);
router.delete('/:id', validate({ params: idParamSchema }), watchlistController.remove);
router.patch(
  '/:id/check',
  validate({ params: idParamSchema, body: markWatchCheckedSchema }),
  watchlistController.check
);

export default router;

