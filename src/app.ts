import express, { type Application } from 'express';
import authRoutes from './modules/auth/auth.route.js';
import eventRoutes from './modules/event/event.route.js';
import { globalErrorHandler } from './middleware/error.middleware.js';

const app: Application = express();

app.use(express.json());
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/events', eventRoutes);
app.use(globalErrorHandler);

export default app;
