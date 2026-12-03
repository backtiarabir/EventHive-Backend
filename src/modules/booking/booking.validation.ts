import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z
    .number()
    .int('Event ID must be an integer')
    .positive('Event ID must be a positive integer'),
  tickets_booked: z
    .number()
    .int('Tickets booked must be an integer')
    .min(1, 'Must book at least 1 ticket'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;