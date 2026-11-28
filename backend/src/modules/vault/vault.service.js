import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { escapeRegex, parsePagination } from '../../utils/pagination.js';
import { VaultItem } from './vault.model.js';

export async function createVaultItem(user, payload) {
  return VaultItem.create({
    ...payload,
    owner: user._id,
    category: payload.category || 'PROFILE',
  });
}

export async function listVaultItems(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { owner: user._id };

  if (query.category) filter.category = query.category;
  if (query.isPinned !== undefined) {
    filter.isPinned = query.isPinned === 'true';
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { tag: regex }, { url: regex }, { notes: regex }];
  }

  const [items, total] = await Promise.all([
    VaultItem.find(filter).sort({ isPinned: -1, updatedAt: -1 }).skip(skip).limit(limit),
    VaultItem.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getVaultItemById(user, id) {
  const item = await VaultItem.findOne({ _id: id, owner: user._id });
  if (!item) {
    throw new ApiError(404, 'Vault item not found');
  }
  return item;
}

export async function updateVaultItem(user, id, payload) {
  const item = await VaultItem.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!item) {
    throw new ApiError(404, 'Vault item not found');
  }
  return item;
}

export async function deleteVaultItem(user, id) {
  const deleted = await VaultItem.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Vault item not found');
  }
}

