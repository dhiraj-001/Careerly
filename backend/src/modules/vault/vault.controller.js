import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as vaultService from './vault.service.js';

export const create = asyncHandler(async (req, res) => {
  const item = await vaultService.createVaultItem(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Vault item saved successfully',
    data: item,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await vaultService.listVaultItems(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Vault items fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const item = await vaultService.getVaultItemById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Vault item fetched successfully',
    data: item,
  });
});

export const update = asyncHandler(async (req, res) => {
  const item = await vaultService.updateVaultItem(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Vault item updated successfully',
    data: item,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await vaultService.deleteVaultItem(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Vault item deleted successfully',
    data: null,
  });
});

