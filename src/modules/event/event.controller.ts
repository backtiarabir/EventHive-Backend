import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../../utils/AppError.js';
import { createEventSchema, updateEventSchema } from './event.validation.js';
import * as eventService from './event.service.js';

const parseEventId = (rawId: string | string[] | undefined): number => {
  const idStr = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idStr || !/^\d+$/.test(idStr)) {
    throw new AppError(400, 'Invalid event ID');
  }
  const id = Number(idStr);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'Invalid event ID');
  }
  return id;
};

export const createEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = createEventSchema.parse(req.body);
    const event = await eventService.createEvent(validatedData, req.user!.id);

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const rawSearch = req.query.search;
    const search =
      typeof rawSearch === 'string' && rawSearch.trim() !== ''
        ? rawSearch.trim()
        : undefined;

    const events = await eventService.getAllEvents(search);

    res.status(200).json({
      success: true,
      message: 'Events retrieved successfully',
      data: events,
    });
  } catch (error) {
    next(error);
  }
};

export const getSingleEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id);
    const event = await eventService.getSingleEvent(id);

    res.status(200).json({
      success: true,
      message: 'Event retrieved successfully',
      data: event,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id);
    const validatedData = updateEventSchema.parse(req.body);
    const updatedEvent = await eventService.updateEvent(id, req.user!, validatedData);

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      data: updatedEvent,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEvent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = parseEventId(req.params.id);
    await eventService.deleteEvent(id, req.user!);

    res.status(200).json({
      success: true,
      message: 'Event deleted successfully',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};