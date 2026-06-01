import jwt from 'jsonwebtoken';
import { config } from '../config';
import { JwtPayload, UserRole } from '../types';

export const generateAccessToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, config.jwt.secret, { expiresIn: config.jwt.expiresIn } as jwt.SignOptions);
};

export const generateRefreshToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, config.jwt.refreshSecret, { expiresIn: config.jwt.refreshExpiresIn } as jwt.SignOptions);
};

export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(token, config.jwt.secret) as JwtPayload;
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(token, config.jwt.refreshSecret) as JwtPayload;
};

export const generateQRToken = (data: { leaveId: string; studentId: string; expiresAt: number }): string => {
  return jwt.sign(data, config.qrTokenSecret, { expiresIn: '7d' });
};

export const verifyQRToken = (token: string): { leaveId: string; studentId: string; expiresAt: number } => {
  return jwt.verify(token, config.qrTokenSecret) as { leaveId: string; studentId: string; expiresAt: number };
};

export const generatePasswordResetToken = (): string => {
  return jwt.sign({ purpose: 'reset' }, config.jwt.secret, { expiresIn: '1h' });
};

export const createTokenPayload = (userId: string, role: UserRole, email: string): JwtPayload => ({
  userId,
  role,
  email,
});
