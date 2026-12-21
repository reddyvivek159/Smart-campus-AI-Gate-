import { Request, Response } from 'express';
import { SecurityLog, QRPass, Security } from '../models';
import { validateQRPass } from '../services/qrService';
import { getSecurityProfile } from '../utils/profileHelpers';

export const scanQR = async (req: Request, res: Response): Promise<void> => {
  try {
    const security = await getSecurityProfile(req.user!.userId);
    const token = req.body.token;
    const result = await validateQRPass(token);

    // Determine log action:
    // - 'entry'         → first-time valid scan  (counts as Today Entries)
    // - 'scan_duplicate' → pass already scanned  (does NOT count as entry)
    // - 'scan_invalid'  → invalid/expired/denied
    const action =
      result.alreadyScanned ? 'scan_duplicate' :
      result.valid          ? 'entry' :
                              'scan_invalid';

    await SecurityLog.create({
      securityId: security?._id,
      qrPassId:   result.pass?._id,
      studentId:  result.student?._id,
      action,
      result:     result.valid ? 'granted' : 'denied',
      details:    result.message,
      ipAddress:  req.ip,
    });

    res.json({
      success:        true,
      valid:          result.valid,
      alreadyScanned: result.alreadyScanned ?? false,
      message:        result.message,
      student: result.student
        ? { fullName: result.student.fullName, registerNumber: result.student.registerNumber }
        : undefined,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Scan failed' });
  }
};

export const getSecurityLogs = async (_req: Request, res: Response): Promise<void> => {
  try {
    const logs = await SecurityLog.find()
      .populate('studentId securityId')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, logs });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getActivePermissions = async (_req: Request, res: Response): Promise<void> => {
  try {
    const passes = await QRPass.find({ expiresAt: { $gt: new Date() }, isUsed: false })
      .populate({ path: 'student', populate: 'department' })
      .populate('leaveRequest');
    res.json({ success: true, passes });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getSecurityDashboard = async (_req: Request, res: Response): Promise<void> => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const logs = await SecurityLog.find({ createdAt: { $gte: today } });
    const exits      = logs.filter((l) => l.action === 'exit').length;
    const entries    = logs.filter((l) => l.action === 'entry').length;
    const violations = logs.filter((l) => l.result === 'denied').length;
    const activePasses = await QRPass.countDocuments({ expiresAt: { $gt: new Date() }, isUsed: false });
    res.json({
      success: true,
      exits,
      entries,
      activePasses,
      violations,
    });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getTodayStats = getSecurityDashboard;

export const recordExit = async (req: Request, res: Response): Promise<void> => {
  try {
    const pass = await QRPass.findById(req.params.passId);
    if (!pass) {
      res.status(404).json({ success: false, message: 'Pass not found' });
      return;
    }
    pass.exitTime = new Date();
    await pass.save();
    res.json({ success: true, pass });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const recordEntry = async (req: Request, res: Response): Promise<void> => {
  try {
    const pass = await QRPass.findById(req.params.passId);
    if (!pass) {
      res.status(404).json({ success: false, message: 'Pass not found' });
      return;
    }
    pass.entryTime = new Date();
    if (pass.exitTime) {
      pass.durationOutside = Math.round((pass.entryTime.getTime() - pass.exitTime.getTime()) / 60000);
    }
    await pass.save();
    res.json({ success: true, pass });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
