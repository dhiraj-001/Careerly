import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as watchlistService from './watchlist.service.js';

export const create = asyncHandler(async (req, res) => {
  const watch = await watchlistService.createWatch(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Company watch created successfully',
    data: watch,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await watchlistService.listWatches(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Company watches fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const watch = await watchlistService.getWatchById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Company watch fetched successfully',
    data: watch,
  });
});

export const update = asyncHandler(async (req, res) => {
  const watch = await watchlistService.updateWatch(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Company watch updated successfully',
    data: watch,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await watchlistService.deleteWatch(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Company watch deleted successfully',
    data: null,
  });
});

export const check = asyncHandler(async (req, res) => {
  const watch = await watchlistService.markWatchChecked(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Company watch marked as checked',
    data: watch,
  });
});

