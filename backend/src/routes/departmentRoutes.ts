import { Router } from 'express';
import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
} from '../controllers/departmentController';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';

const router = Router();

router.get('/', getDepartments);
router.get('/programs', getPrograms);
router.get('/:id', getDepartmentById);

router.post('/', authenticate, authorize(UserRole.ADMIN), createDepartment);
router.put('/:id', authenticate, authorize(UserRole.ADMIN), updateDepartment);
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), deleteDepartment);
router.post('/programs', authenticate, authorize(UserRole.ADMIN), createProgram);
router.put('/programs/:id', authenticate, authorize(UserRole.ADMIN), updateProgram);
router.delete('/programs/:id', authenticate, authorize(UserRole.ADMIN), deleteProgram);

export default router;
