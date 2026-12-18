const notificationService = require('./notification.service');
const { sendSuccess } = require('../../utils/apiResponse');

async function listNotifications(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit || 30), 100);
    const offset = Math.max(Number(req.query.offset || 0), 0);
    const unreadOnly = req.query.unreadOnly === true || req.query.unreadOnly === 'true';
    const data = await notificationService.getUserNotifications(req.user.id, { limit, offset, unreadOnly });
    return sendSuccess(res, {
      message: 'Notifications retrieved successfully',
      data,
    });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    await notificationService.markAsRead(req.user.id, Number(req.params.id));
    return sendSuccess(res, { message: 'Notification marked as read' });
  } catch (err) {
    next(err);
  }
}

async function markAllNotificationsRead(req, res, next) {
  try {
    await notificationService.markAllAsRead(req.user.id);
    return sendSuccess(res, { message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
