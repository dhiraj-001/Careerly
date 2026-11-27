import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as reminderService from './reminder.service.js';

export const create = asyncHandler(async (req, res) => {
  const reminder = await reminderService.createReminder(req.user, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Reminder created successfully',
    data: reminder,
  });
});

export const list = asyncHandler(async (req, res) => {
  const { items, meta } = await reminderService.listReminders(req.user, req.validated.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminders fetched successfully',
    data: items,
    meta,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const reminder = await reminderService.getReminderById(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminder fetched successfully',
    data: reminder,
  });
});

export const update = asyncHandler(async (req, res) => {
  const reminder = await reminderService.updateReminder(req.user, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminder updated successfully',
    data: reminder,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await reminderService.deleteReminder(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminder deleted successfully',
    data: null,
  });
});

export const complete = asyncHandler(async (req, res) => {
  const reminder = await reminderService.completeReminder(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminder marked as completed',
    data: reminder,
  });
});

export const dismiss = asyncHandler(async (req, res) => {
  const reminder = await reminderService.dismissReminder(req.user, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Reminder dismissed',
    data: reminder,
  });
});

export const upcoming = asyncHandler(async (req, res) => {
  const { items, meta } = await reminderService.getUpcomingReminders(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Upcoming reminders fetched successfully',
    data: items,
    meta,
  });
});

export const overdue = asyncHandler(async (req, res) => {
  const { items, meta } = await reminderService.getOverdueReminders(
    req.user,
    req.validated.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Overdue reminders fetched successfully',
    data: items,
    meta,
  });
});

