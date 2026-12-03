import { AppError } from '../../utils/AppError.js';
import * as eventRepository from './event.repository.js';
import type { CreateEventInput, UpdateEventInput } from './event.validation.js';

interface AuthUser {
  id: number;
  role: 'attendee' | 'organizer';
}

export const createEvent = async (payload: CreateEventInput, organizerId: number) => {
  return await eventRepository.createEvent({
    ...payload,
    organizer_id: organizerId,
  });
};

export const getAllEvents = async (search?: string) => {
  return await eventRepository.findAllEvents(search);
};

export const getSingleEvent = async (id: number) => {
  const event = await eventRepository.findEventByIdWithOrganizer(id);
  if (!event) {
    throw new AppError(404, 'Event not found');
  }
  return event;
};

export const updateEvent = async (
  id: number,
  user: AuthUser,
  payload: UpdateEventInput
) => {
  // 1. Check resource exists first (404)
  const existingEvent = await eventRepository.findEventById(id);
  if (!existingEvent) {
    throw new AppError(404, 'Event not found');
  }

  // 2. Check role & ownership (403)
  if (user.role !== 'organizer' || existingEvent.organizer_id !== user.id) {
    throw new AppError(403, 'Forbidden: Only the event organizer can update this event');
  }

  // 3. Seat adjustment rule if total_seats is provided
  let updatedAvailableSeats: number | undefined = undefined;
  if (payload.total_seats !== undefined) {
    const soldTickets = await eventRepository.getConfirmedSoldTickets(id);
    const newAvailable = payload.total_seats - soldTickets;

    if (newAvailable < 0) {
      throw new AppError(
        400,
        `total_seats cannot be lower than already sold confirmed tickets (${soldTickets})`
      );
    }
    updatedAvailableSeats = newAvailable;
  }

  return await eventRepository.updateEventById(id, {
    ...payload,
    available_seats: updatedAvailableSeats,
  });
};

export const deleteEvent = async (id: number, user: AuthUser): Promise<void> => {
  // 1. Check resource exists first (404)
  const existingEvent = await eventRepository.findEventById(id);
  if (!existingEvent) {
    throw new AppError(404, 'Event not found');
  }

  // 2. Check role & ownership (403)
  if (user.role !== 'organizer' || existingEvent.organizer_id !== user.id) {
    throw new AppError(403, 'Forbidden: Only the event organizer can delete this event');
  }

  // 3. Block deletion if confirmed bookings exist (400)
  const confirmedCount = await eventRepository.countConfirmedBookings(id);
  if (confirmedCount > 0) {
    throw new AppError(400, 'Cannot delete event with confirmed bookings');
  }

  await eventRepository.deleteEventById(id);
};