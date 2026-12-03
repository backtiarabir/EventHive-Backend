import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware.js';
import * as eventController from './event.controller.js';

const router = Router();

router.post('/', authenticate, authorizeRoles('organizer'), eventController.createEvent);
router.get('/', eventController.getAllEvents);
router.get('/:id', eventController.getSingleEvent);
router.patch('/:id', authenticate, eventController.updateEvent);
router.delete('/:id', authenticate, eventController.deleteEvent);

export default router;