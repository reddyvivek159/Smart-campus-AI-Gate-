import { Request } from 'express';
import { AuditLog } from '../models';
import { getClientInfo } from '../utils/helpers';

export const logAudit = async (
  req: Request,
  action: string,
  resource?: string,
  resourceId?: string,
  details?: Record<string, unknown>
): Promise<void> => {
  try {
    const { ipAddress, userAgent } = getClientInfo(req);
    await AuditLog.create({
      userId: req.user?.userId,
      role: req.user?.role,
      action,
      resource,
      resourceId,
      details,
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
};
