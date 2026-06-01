import { Router } from 'express';
import {
  scanQR,
  getSecurityLogs,
  getActivePermissions,
  getSecurityDashboard,
  getTodayStats,
  recordEntry,
  recordExit,
} from '../controllers/securityController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.SECURITY, UserRole.ADMIN, UserRole.PRINCIPAL));

router.get('/today-stats', getTodayStats);
router.get('/dashboard', getSecurityDashboard);
router.get('/logs', getSecurityLogs);
router.get('/active-permissions', getActivePermissions);
router.post('/scan', scanQR);
router.post('/entry/:passId', recordEntry);
router.post('/exit/:passId', recordExit);

export default router;
