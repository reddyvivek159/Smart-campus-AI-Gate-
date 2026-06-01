import connectDB from '../config/database';
import { Department, Program, User, Admin } from '../models';
import { hashPassword } from '../utils/password';
import { UserRole, UserStatus } from '../types';

const departments = [
  { name: 'Computer Science and Engineering', code: 'CSE', description: 'CSE Department' },
  { name: 'AI & DS', code: 'AIDS', description: 'Artificial Intelligence and Data Science' },
  { name: 'Information Technology', code: 'IT', description: 'IT Department' },
  { name: 'Electronics and Communication Engineering', code: 'ECE', description: 'ECE Department' },
  { name: 'Electrical and Electronics Engineering', code: 'EEE', description: 'EEE Department' },
  { name: 'Civil Engineering', code: 'CIVIL', description: 'Civil Engineering Department' },
  { name: 'Mechanical Engineering', code: 'MECH', description: 'Mechanical Engineering Department' },
  { name: 'Master of Business Administration', code: 'MBA', description: 'MBA Department' },
  { name: 'Master of Computer Applications', code: 'MCA', description: 'MCA Department' },
];

const programs = [
  { name: 'B.Tech', code: 'BTECH', duration: 4 },
  { name: 'M.Tech', code: 'MTECH', duration: 2 },
  { name: 'MBA', code: 'MBA', duration: 2 },
  { name: 'MCA', code: 'MCA', duration: 2 },
  { name: 'PhD', code: 'PHD', duration: 3 },
];

const ADMIN_EMAIL = 'admin@saveetha.ac.in';
const ADMIN_PASSWORD = 'Admin@123';

const seed = async (): Promise<void> => {
  try {
    await connectDB();
    console.log('Starting database seed...');

    for (const dept of departments) {
      await Department.findOneAndUpdate(
        { code: dept.code },
        { $setOnInsert: dept },
        { upsert: true, new: true }
      );
    }
    console.log(`Seeded ${departments.length} departments`);

    for (const program of programs) {
      await Program.findOneAndUpdate(
        { code: program.code },
        { $setOnInsert: program },
        { upsert: true, new: true }
      );
    }
    console.log(`Seeded ${programs.length} programs`);

    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
    if (!existingAdmin) {
      const hashedPassword = await hashPassword(ADMIN_PASSWORD);
      const adminUser = await User.create({
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        isEmailVerified: true,
        isParentEmailVerified: true,
      });

      await Admin.create({
        userId: adminUser._id,
        employeeId: 'ADMIN001',
        name: 'System Administrator',
        isSuperAdmin: true,
      });

      console.log(`Default admin created: ${ADMIN_EMAIL}`);
    } else {
      console.log('Default admin already exists, skipping');
    }

    console.log('Database seed completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exit(1);
  }
};

seed();
