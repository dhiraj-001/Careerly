import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { idParamSchema } from '../../utils/validation.js';
import * as noteController from './note.controller.js';
import { createNoteSchema, listNotesQuerySchema, updateNoteSchema } from './note.validation.js';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createNoteSchema }), noteController.create);
router.get('/', validate({ query: listNotesQuerySchema }), noteController.list);
router.get('/:id', validate({ params: idParamSchema }), noteController.getOne);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateNoteSchema }),
  noteController.update
);
router.delete('/:id', validate({ params: idParamSchema }), noteController.remove);

export default router;

