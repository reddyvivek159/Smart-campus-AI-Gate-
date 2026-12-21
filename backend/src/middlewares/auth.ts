import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { UserRole, UserStatus } from '../types';
import { User } from '../models';

export const authenticate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      res.status(401).json({ success: false, message: 'Access token required' });
      return;
    }

    const token = authHeader.split(' ')[1];

    // verifyAccessToken is synchronous (jwt.verify) — wrapping here prevents
    // unhandled rejections and ensures VAL-142 timeout doesn't occur
    let decoded: ReturnType<typeof verifyAccessToken>;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      res.status(401).json({ success: false, message: 'Invalid or expired token' });
      return;
    }

    // Use lean() for faster DB read (VAL-142 optimization)
    const user = await User.findById(decoded.userId).select('status lockUntil role email').lean();

    if (!user) {
      res.status(401).json({ success: false, message: 'Account not found' });
      return;
    }

    if (user.status !== UserStatus.ACTIVE) {
      res.status(401).json({ success: false, message: 'Account inactive' });
      return;
    }

    // RBAC: check account lock (VAL-015 — horizontal privilege escalation)
    if (user.lockUntil && new Date(user.lockUntil) > new Date()) {
      res.status(423).json({ success: false, message: 'Account temporarily locked' });
      return;
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }
    // Strict role check — VAL-015 horizontal privilege escalation prevention
    if (!roles.includes(req.user.role as UserRole)) {
      res.status(403).json({ success: false, message: 'Insufficient permissions' });
      return;
    }
    next();
  };
};

export const optionalAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      try {
        req.user = verifyAccessToken(token);
      } catch {
        // Token invalid — continue as unauthenticated
      }
    }
    next();
  } catch {
    next();
  }
};
