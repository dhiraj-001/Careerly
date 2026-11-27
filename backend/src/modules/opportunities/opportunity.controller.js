import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as opportunityService from './opportunity.service.js';

export const create = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.createOpportunity(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Opportunity created successfully',
    data: opportunity,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await opportunityService.listOpportunities(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunities fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.getOpportunityById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunity fetched successfully',
    data: opportunity,
  });
});

export const update = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.updateOpportunity(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunity updated successfully',
    data: opportunity,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await opportunityService.deleteOpportunity(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunity deleted successfully',
    data: null,
  });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.updateOpportunityStatus(
    req.user,
    req.params.id,
    req.body.status
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunity status updated successfully',
    data: opportunity,
  });
});

export const toggleBookmark = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.toggleBookmark(
    req.user,
    req.params.id,
    req.body?.isBookmarked
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Opportunity bookmark updated successfully',
    data: opportunity,
  });
});

export const upcomingDeadlines = asyncHandler(async (req, res) => {
  const { items, meta } = await opportunityService.getUpcomingDeadlines(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Upcoming deadlines fetched successfully',
    data: items,
    meta,
  });
});

export const overdueDeadlines = asyncHandler(async (req, res) => {
  const { items, meta } = await opportunityService.getOverdueDeadlines(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Overdue deadlines fetched successfully',
    data: items,
    meta,
  });
});

