import { z } from 'zod';

const validDateString = z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
  message: 'Invalid date format',
});

export const createEventSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  category: z.string().min(1, 'Category is required'),
  date: validDateString,
  location: z.string().min(1, 'Location is required'),
  total_seats: z
    .number()
    .int('Total seats must be an integer')
    .positive('Total seats must be greater than 0'),
  price: z.number().min(0, 'Price must be 0 or greater'),
});

export const updateEventSchema = z
  .object({
    title: z.string().min(1, 'Title cannot be empty').optional(),
    description: z.string().min(1, 'Description cannot be empty').optional(),
    category: z.string().min(1, 'Category cannot be empty').optional(),
    date: validDateString.optional(),
    location: z.string().min(1, 'Location cannot be empty').optional(),
    total_seats: z
      .number()
      .int('Total seats must be an integer')
      .positive('Total seats must be greater than 0')
      .optional(),
    price: z.number().min(0, 'Price must be 0 or greater').optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    { message: 'At least one updatable field is required' }
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;