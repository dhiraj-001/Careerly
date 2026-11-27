import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as interviewService from './interview.service.js';

export const create = asyncHandler(async (req, res) => {
  const interview = await interviewService.createInterview(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Interview created successfully',
    data: interview,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await interviewService.listInterviews(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interviews fetched successfully',
    data: items,
    meta,
  });
});

export const upcoming = asyncHandler(async (req, res) => {
  const { items, meta } = await interviewService.getUpcomingInterviews(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Upcoming interviews fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const interview = await interviewService.getInterviewById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interview fetched successfully',
    data: interview,
  });
});

export const update = asyncHandler(async (req, res) => {
  const interview = await interviewService.updateInterview(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interview updated successfully',
    data: interview,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await interviewService.deleteInterview(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Interview deleted successfully',
    data: null,
  });
});

