import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as applicationService from './application.service.js';

export const create = asyncHandler(async (req, res) => {
  const application = await applicationService.createApplication(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Application created successfully',
    data: application,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await applicationService.listApplications(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Applications fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const application = await applicationService.getApplicationById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application fetched successfully',
    data: application,
  });
});

export const update = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplication(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application updated successfully',
    data: application,
  });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const application = await applicationService.updateApplicationStatus(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application status updated successfully',
    data: application,
  });
});

export const reapply = asyncHandler(async (req, res) => {
  const application = await applicationService.reapplyApplication(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Reapplication created successfully',
    data: application,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await applicationService.deleteApplication(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application deleted successfully',
    data: null,
  });
});

export const statistics = asyncHandler(async (req, res) => {
  const stats = await applicationService.getApplicationStatistics(req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Application statistics fetched successfully',
    data: stats,
  });
});

