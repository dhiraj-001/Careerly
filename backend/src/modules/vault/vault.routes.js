import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as vaultController from './vault.controller.js';
import {
  createVaultItemSchema,
  listVaultQuerySchema,
  updateVaultItemSchema,
} from './vault.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createVaultItemSchema }), vaultController.create);
router.get('/', validate({ query: listVaultQuerySchema }), vaultController.list);
router.get('/:id', validate({ params: idParamSchema }), vaultController.getOne);
router.patch('/:id', validate({ params: idParamSchema, body: updateVaultItemSchema }), vaultController.update);
router.delete('/:id', validate({ params: idParamSchema }), vaultController.remove);

export default router;

