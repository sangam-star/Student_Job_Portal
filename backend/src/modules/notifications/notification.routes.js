const express = require('express');
const { authenticate } = require('../../middleware/auth');
const controller = require('./notification.controller');

const router = express.Router();

router.use(authenticate);
router.get('/', controller.listNotifications);
router.put('/read-all', controller.markAllNotificationsRead);
router.put('/:id/read', controller.markNotificationRead);

module.exports = router;
