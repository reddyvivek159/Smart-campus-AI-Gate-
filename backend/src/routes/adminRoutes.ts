import { Router } from 'express';
import {
  getUsers,
  getUserById,
  updateUserStatus,
  activateUser,
  deactivateUser,
  suspendUser,
  deleteUser,
  resetUserPassword,
  changeUserRole,
  transferDepartment,
  getAuditLogs,
  getDashboardStats,
  getMentors,
  getMentorAssignments,
  updateMentorAssignments,
} from '../controllers/adminController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.ADMIN));

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.get('/users/:id', getUserById);
router.patch('/users/:id/status', updateUserStatus);
router.patch('/users/:id/activate', activateUser);
router.patch('/users/:id/deactivate', deactivateUser);
router.patch('/users/:id/suspend', suspendUser);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/reset-password', resetUserPassword);
router.patch('/users/:id/role', changeUserRole);
router.patch('/users/:id/transfer-department', transferDepartment);
router.get('/audit-logs', getAuditLogs);
router.get('/mentors', getMentors);
router.get('/mentors/:mentorId/assignments', getMentorAssignments);
router.put('/mentors/:mentorId/assignments', updateMentorAssignments);

export default router;
