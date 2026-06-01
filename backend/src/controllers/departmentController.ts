import { Request, Response } from 'express';
import { Department, Program } from '../models';

export const getDepartments = async (_req: Request, res: Response): Promise<void> => {
  try {
    const departments = await Department.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, departments });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getDepartmentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) {
      res.status(404).json({ success: false, message: 'Not found' });
      return;
    }
    res.json({ success: true, department });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const createDepartment = async (req: Request, res: Response): Promise<void> => {
  try {
    const department = await Department.create(req.body);
    res.status(201).json({ success: true, department });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const updateDepartment = async (req: Request, res: Response): Promise<void> => {
  try {
    const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, department });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const deleteDepartment = async (req: Request, res: Response): Promise<void> => {
  try {
    await Department.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const getPrograms = async (_req: Request, res: Response): Promise<void> => {
  try {
    const programs = await Program.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, programs });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const createProgram = async (req: Request, res: Response): Promise<void> => {
  try {
    const program = await Program.create(req.body);
    res.status(201).json({ success: true, program });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const updateProgram = async (req: Request, res: Response): Promise<void> => {
  try {
    const program = await Program.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, program });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};

export const deleteProgram = async (req: Request, res: Response): Promise<void> => {
  try {
    await Program.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: 'Failed' });
  }
};
