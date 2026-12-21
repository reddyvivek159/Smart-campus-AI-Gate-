import { Router } from 'express';
import {
  getInstitutionAnalytics,
  getDetailedAnalytics,
  getDepartmentsOverview,
  getSecurityLogs,
  getLeaveRequests,
} from '../controllers/principalController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.PRINCIPAL));

router.get('/analytics', getInstitutionAnalytics);
router.get('/detailed-analytics', getDetailedAnalytics);
router.get('/departments', getDepartmentsOverview);
router.get('/security-logs', getSecurityLogs);
router.get('/leave-requests', getLeaveRequests);

export default router;
