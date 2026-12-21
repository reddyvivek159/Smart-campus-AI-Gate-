import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  GraduationCap, Users, Shield, UserCog, BookOpen, Crown, ScanLine, ArrowLeft,
} from 'lucide-react';
import { UserRole } from '@/types';

const roles: {
  role: UserRole;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  canRegister: boolean;
}[] = [
  { role: 'student',   title: 'Student',   description: 'Courses, attendance, leave & QR passes', icon: GraduationCap, color: 'bg-primary',         canRegister: true  },
  { role: 'faculty',   title: 'Faculty',   description: 'Courses, attendance & approvals',         icon: BookOpen,      color: 'bg-indigo-500',      canRegister: true  },
  { role: 'mentor',    title: 'Mentor',    description: 'Mentees & leave approvals',               icon: Users,         color: 'bg-violet-500',      canRegister: true  },
  { role: 'hod',       title: 'HOD',       description: 'Department analytics',                    icon: UserCog,       color: 'bg-purple-500',      canRegister: true  },
  { role: 'principal', title: 'Principal', description: 'Institution operations',                  icon: Crown,         color: 'bg-amber-500',       canRegister: true  },
  { role: 'security',  title: 'Security',  description: 'QR gate verification',                    icon: ScanLine,      color: 'bg-teal-500',        canRegister: true  },
  { role: 'admin',     title: 'Admin',     description: 'Users & system setup',                    icon: Shield,        color: 'bg-rose-500',        canRegister: false },
];

export default function PortalPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/90 backdrop-blur sticky top-0 z-10 shadow-sm shadow-primary/5">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="font-bold text-lg">SMARTCAMPUS AI</span>
          </Link>
          <Link to="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back to home
            </Button>
          </Link>
        </div>
      </header>

      <section className="container mx-auto px-4 py-12">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h1 className="text-3xl font-bold mb-2">Portal access</h1>
          <p className="text-muted-foreground">
            Choose your role to sign in or register. New accounts need email verification and admin activation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-6xl mx-auto">
          {roles.map(({ role, title, description, icon: Icon, color, canRegister }) => (
            <Card
              key={role}
              className="h-full border-border shadow-sm hover:shadow-md hover:shadow-primary/10 hover:-translate-y-0.5 transition-all duration-200 bg-card"
            >
              <CardHeader>
                <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center text-white mb-2 shadow-sm`}>
                  <Icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-lg">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Link to={`/login/${role}`} className="block">
                  <Button className="w-full" size="sm">Login</Button>
                </Link>
                {canRegister && (
                  <Link to={role === 'student' ? '/register' : `/register/${role}`} className="block">
                    <Button className="w-full" size="sm" variant="outline">Register</Button>
                  </Link>
                )}
                {role === 'admin' && (
                  <p className="text-xs text-muted-foreground pt-1">Admin login only (seed / assigned account)</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
