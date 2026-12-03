import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.middleware.js';
import * as bookingController from './booking.controller.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorizeRoles('attendee', 'organizer'),
  bookingController.createBooking
);

router.get(
  '/my-bookings',
  authenticate,
  authorizeRoles('attendee', 'organizer'),
  bookingController.getMyBookings
);

router.get(
  '/',
  authenticate,
  authorizeRoles('attendee', 'organizer'),
  bookingController.getMyBookings
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorizeRoles('attendee', 'organizer'),
  bookingController.cancelBooking
);

export default router;