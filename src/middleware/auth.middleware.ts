import '../types/express.js';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/AppError.js';

interface JwtUserPayload {
  id: number;
  role: 'attendee' | 'organizer';
}

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, 'Unauthorized: Missing token');
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();

    if (!token) {
      throw new AppError(401, 'Unauthorized: Malformed token');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as JwtUserPayload;
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    next(new AppError(401, 'Unauthorized: Invalid or expired token'));
  }
};

export const authorizeRoles = (...allowedRoles: Array<'attendee' | 'organizer'>) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'Forbidden: Insufficient permissions'));
      return;
    }
    next();
  };
};