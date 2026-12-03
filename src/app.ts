import express, { type Application, type Request, type Response } from 'express';
import authRoutes from './modules/auth/auth.route.js';
import eventRoutes from './modules/event/event.route.js';
import bookingRoutes from './modules/booking/booking.route.js';
import { globalErrorHandler } from './middleware/error.middleware.js';

const app: Application = express();

app.use(express.json());

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'EventHive API is running smoothly!',
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use(globalErrorHandler);

export default app;
