const express = require('express');
const Joi = require('joi');
const { authenticate } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('./notification.controller');

const router = express.Router();

const listNotificationsQuerySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(30),
  offset: Joi.number().integer().min(0).max(100000).default(0),
  unreadOnly: Joi.boolean().default(false),
});

router.use(authenticate);
router.get('/', validate(listNotificationsQuerySchema, 'query'), controller.listNotifications);
router.put('/read-all', controller.markAllNotificationsRead);
router.put('/:id/read', validate(validate.idParamSchema, 'params'), controller.markNotificationRead);

module.exports = router;
