import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError.js';
import * as authRepository from './auth.repository.js';
import type { SignupInput } from './auth.validation.js';

export const registerUser = async (payload: SignupInput) => {
  const existingUser = await authRepository.findUserByEmail(payload.email);
  if (existingUser) {
    throw new AppError(409, 'Email already registered');
  }

  const hashedPassword = await bcrypt.hash(payload.password, 10);
  return await authRepository.createUser(
    payload.name,
    payload.email,
    hashedPassword,
    payload.role
  );
};