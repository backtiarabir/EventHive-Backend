import 'express';

declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: number;
      role: 'attendee' | 'organizer';
    } | undefined;
  }
}