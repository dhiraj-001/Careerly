import { ApiError } from '../../utils/ApiError.js';
import { buildPaginationMeta } from '../../utils/ApiResponse.js';
import { escapeRegex, parsePagination, parseSort } from '../../utils/pagination.js';
import { Application } from '../applications/application.model.js';
import { Opportunity } from '../opportunities/opportunity.model.js';
import { Note } from './note.model.js';

const SORT_ALLOWLIST = ['createdAt', 'updatedAt', 'title'];

async function verifyNoteLinks(userId, { opportunity, application }) {
  if (opportunity) {
    const opp = await Opportunity.findOne({ _id: opportunity, owner: userId }).select('_id').lean();
    if (!opp) {
      throw new ApiError(404, 'Linked opportunity not found');
    }
  }
  if (application) {
    const app = await Application.findOne({ _id: application, owner: userId }).select('_id').lean();
    if (!app) {
      throw new ApiError(404, 'Linked application not found');
    }
  }
}

export async function createNote(user, payload) {
  await verifyNoteLinks(user._id, payload);

  const note = await Note.create({
    ...payload,
    owner: user._id,
    relatedEntityType: payload.relatedEntityType || 'GENERAL',
  });

  await note.populate([
    { path: 'opportunity', select: 'title companyName' },
    { path: 'application', select: 'status currentStage' },
  ]);

  return note;
}

export async function listNotes(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const sort = parseSort(query, SORT_ALLOWLIST, 'createdAt', 'desc');

  const filter = { owner: user._id };
  if (query.relatedEntityType) filter.relatedEntityType = query.relatedEntityType;
  if (query.opportunity) filter.opportunity = query.opportunity;
  if (query.application) filter.application = query.application;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ title: regex }, { content: regex }];
  }

  const [items, total] = await Promise.all([
    Note.find(filter)
      .populate('opportunity', 'title companyName')
      .populate('application', 'status currentStage')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Note.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getNoteById(user, id) {
  const note = await Note.findOne({ _id: id, owner: user._id })
    .populate('opportunity', 'title companyName')
    .populate('application', 'status currentStage');

  if (!note) {
    throw new ApiError(404, 'Note not found');
  }
  return note;
}

export async function updateNote(user, id, payload) {
  await verifyNoteLinks(user._id, payload);

  const note = await Note.findOneAndUpdate(
    { _id: id, owner: user._id },
    { $set: payload },
    { new: true, runValidators: true }
  )
    .populate('opportunity', 'title companyName')
    .populate('application', 'status currentStage');

  if (!note) {
    throw new ApiError(404, 'Note not found');
  }

  return note;
}

export async function deleteNote(user, id) {
  const deleted = await Note.findOneAndDelete({ _id: id, owner: user._id });
  if (!deleted) {
    throw new ApiError(404, 'Note not found');
  }
}

