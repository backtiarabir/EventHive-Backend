import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/AppError.js';
import { createBookingSchema } from './booking.validation.js';
import * as bookingService from './booking.service.js';

const parseBookingId = (rawId: string | string[] | undefined): number => {
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idStr || !/^\d+$/.test(idStr)) {
    throw new AppError(400, 'Invalid booking ID');
  }
  const id = Number(idStr);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid booking ID');
  }
  return id;
};

export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = createBookingSchema.parse(req.body);
    const booking = await bookingService.bookTickets(validatedData, req.user!.id);

    res.status(201).json({
      success: true,
      message: 'Tickets booked successfully',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const bookings = await bookingService.getMyBookings(req.user!.id);

    res.status(200).json({
      success: true,
      message: 'Bookings retrieved successfully',
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const bookingId = parseBookingId(req.params.id);
    const cancelled = await bookingService.cancelBooking(bookingId, req.user!.id);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: cancelled,
    });
  } catch (error) {
    next(error);
  }
};