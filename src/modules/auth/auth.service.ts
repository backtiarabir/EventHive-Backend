import bcrypt from 'bcrypt';
import { AppError } from '../../utils/AppError.js';
import * as authRepository from './auth.repository.js';
import type { SignupInput } from './auth.validation.js';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { LoginInput } from './auth.validation.js';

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

export const loginUser = async (payload: LoginInput) => {
  const user = await authRepository.findUserByEmail(payload.email);
  if (!user || !user.password) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isPasswordValid = await bcrypt.compare(payload.password, user.password);
  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email or password');
  }

  const jwtPayload = { id: user.id, role: user.role };
  const secret = process.env.JWT_SECRET as string;
  const signOptions: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as NonNullable<SignOptions['expiresIn']>,
  };

  const token = jwt.sign(jwtPayload, secret, signOptions);

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};