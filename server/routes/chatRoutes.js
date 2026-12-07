import express from 'express';
import { getConversationHistory, sendMessageAPI, markAsRead, getAdmins } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/admins', protect, getAdmins);
router.get('/:conversationId', protect, getConversationHistory);
router.post('/', protect, sendMessageAPI);
router.put('/:conversationId/read', protect, markAsRead);

export default router;
