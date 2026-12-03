import * as bookingRepository from './booking.repository.js';
import type { CreateBookingInput } from './booking.validation.js';

export const bookTickets = async (payload: CreateBookingInput, userId: number) => {
  return await bookingRepository.createBookingWithTransaction(
    payload.event_id,
    userId,
    payload.tickets_booked
  );
};

export const getMyBookings = async (userId: number) => {
  return await bookingRepository.findBookingsByUserId(userId);
};

export const cancelBooking = async (bookingId: number, userId: number) => {
  return await bookingRepository.cancelBookingWithTransaction(bookingId, userId);
};