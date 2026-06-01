import { Request, Response } from 'express';

export const notImplemented = (_req: Request, res: Response): void => {
  res.status(501).json({ success: false, message: 'Not implemented' });
};
