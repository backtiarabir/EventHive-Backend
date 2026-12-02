import type { Request, Response, NextFunction } from 'express';
import { signupSchema } from './auth.validation.js';
import * as authService from './auth.service.js';

export const signup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validatedData = signupSchema.parse(req.body);
    const newUser = await authService.registerUser(validatedData);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: newUser,
    });
  } catch (error) {
    next(error);
  }
};