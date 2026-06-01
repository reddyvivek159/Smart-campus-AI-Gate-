import { Request } from 'express';
import { UserRole } from '../types';
import { Student, Faculty, Mentor, HOD, Principal, Security, Admin } from '../models';

export const getStudentProfile = async (userId: string) => Student.findOne({ userId });
export const getFacultyProfile = async (userId: string) => Faculty.findOne({ userId });
export const getMentorProfile = async (userId: string) => Mentor.findOne({ userId });
export const getHodProfile = async (userId: string) => HOD.findOne({ userId });
export const getPrincipalProfile = async (userId: string) => Principal.findOne({ userId });
export const getSecurityProfile = async (userId: string) => Security.findOne({ userId });

export const getProfileByRole = async (userId: string, role: UserRole) => {
  switch (role) {
    case UserRole.STUDENT:
      return getStudentProfile(userId);
    case UserRole.FACULTY:
      return getFacultyProfile(userId);
    case UserRole.MENTOR:
      return getMentorProfile(userId);
    case UserRole.HOD:
      return getHodProfile(userId);
    case UserRole.PRINCIPAL:
      return getPrincipalProfile(userId);
    case UserRole.SECURITY:
      return getSecurityProfile(userId);
    default:
      return null;
  }
};

export const requireProfile = async (req: Request, role: UserRole) => {
  if (!req.user) return null;
  return getProfileByRole(req.user.userId, role);
};
