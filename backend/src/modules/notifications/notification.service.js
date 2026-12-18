const db = require('../../config/db');
const { AppError } = require('../../utils/apiResponse');

async function createNotification({ userId, type, title, message, link = null, metadata = null }, connection = null) {
  // Safety: no recipient means nothing to notify. Skip instead of crashing the whole transaction.
  if (!userId) return;

  const executor = connection || db.pool;
  await executor.execute(
    `INSERT INTO notifications (user_id, type, title, message, link, metadata_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      userId,
      type ?? null,
      title ?? null,
      message ?? null,
      link ?? null,
      metadata ? JSON.stringify(metadata) : null,
    ]
  );
}

async function getUserNotifications(userId, { limit = 30, offset = 0, unreadOnly = false } = {}) {
  const whereClause = unreadOnly ? 'WHERE user_id = ? AND is_read = 0' : 'WHERE user_id = ?';
  const rows = await db.query(
    `SELECT id, type, title, message, link, is_read, metadata_json, created_at
     FROM notifications
     ${whereClause}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, Number(limit), Number(offset)]
  );

  const countRows = await db.query(
    'SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND is_read = 0',
    [userId]
  );

  return {
    notifications: rows.map((r) => ({
      ...r,
      is_read: Boolean(r.is_read),
      metadata: typeof r.metadata_json === 'string' ? JSON.parse(r.metadata_json) : r.metadata_json,
    })),
    unreadCount: countRows[0]?.unreadCount || 0,
  };
}

async function markAsRead(userId, notificationId) {
  const result = await db.query(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
    [notificationId, userId]
  );
  if (result.affectedRows === 0) {
    throw new AppError('Notification not found', 404);
  }
  return true;
}

async function markAllAsRead(userId) {
  await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
  return true;
}

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
};
