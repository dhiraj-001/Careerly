import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as examService from './exam.service.js';

export const create = asyncHandler(async (req, res) => {
  const exam = await examService.createExam(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Exam created successfully',
    data: exam,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await examService.listExams(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Exams fetched successfully',
    data: items,
    meta,
  });
});

export const upcoming = asyncHandler(async (req, res) => {
  const { items, meta } = await examService.getUpcomingExams(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Upcoming exams fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const exam = await examService.getExamById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Exam fetched successfully',
    data: exam,
  });
});

export const update = asyncHandler(async (req, res) => {
  const exam = await examService.updateExam(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Exam updated successfully',
    data: exam,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await examService.deleteExam(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Exam deleted successfully',
    data: null,
  });
});

