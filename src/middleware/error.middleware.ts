import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Server Error:', err);
  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path[issue.path.length - 1]?.toString() || 'unknown',
      message: issue.message,
    }));

    res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors,
    });
    return;
  }

  console.error('Unhandled Error:', err);
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: 'Internal Server Error',
  });
};