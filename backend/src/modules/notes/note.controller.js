import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as noteService from './note.service.js';

export const create = asyncHandler(async (req, res) => {
  const note = await noteService.createNote(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Note created successfully',
    data: note,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await noteService.listNotes(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notes fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const note = await noteService.getNoteById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Note fetched successfully',
    data: note,
  });
});

export const update = asyncHandler(async (req, res) => {
  const note = await noteService.updateNote(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Note updated successfully',
    data: note,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await noteService.deleteNote(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Note deleted successfully',
    data: null,
  });
});

