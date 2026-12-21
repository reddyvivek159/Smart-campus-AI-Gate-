import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { notificationService } from '@/services';
import { showNotificationPopup } from '@/store/toastStore';
import { setSocket } from '@/lib/socket';
import { getSocketUrl } from '@/services/api';

const socketBaseUrl = getSocketUrl();

export function NotificationListener() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const seenIds = useRef<Set<string>>(new Set());
  const socketRef = useRef<Socket | null>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!accessToken || !user) {
      seenIds.current.clear();
      initialized.current = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
      return;
    }

    const handleIncoming = (n: {
      _id: string;
      title: string;
      message: string;
      link?: string;
      category?: string;
    }) => {
      if (seenIds.current.has(n._id)) return;
      seenIds.current.add(n._id);
      showNotificationPopup(n.title, n.message, n.link);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (n.category === 'attendance') {
        queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
        queryClient.invalidateQueries({ queryKey: ['attendance-summary'] });
      }
      if (n.category === 'leave') {
        queryClient.invalidateQueries({ queryKey: ['my-leaves'] });
        queryClient.invalidateQueries({ queryKey: ['faculty-leaves'] });
        queryClient.invalidateQueries({ queryKey: ['mentor-leaves'] });
        queryClient.invalidateQueries({ queryKey: ['principal-leaves'] });
        queryClient.invalidateQueries({ queryKey: ['mentor-report'] });
      }
    };

    const seedSeen = async () => {
      try {
        const res = await notificationService.getAll();
        (res.data?.notifications ?? []).forEach((n: { _id: string }) => {
          seenIds.current.add(n._id);
        });
        initialized.current = true;
      } catch {
        initialized.current = true;
      }
    };

    seedSeen();

    const socket = io(socketBaseUrl || undefined, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    const invalidateAttendance = () => {
      queryClient.invalidateQueries({ queryKey: ['today-activity'] });
      queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['session-records'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['hod-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['principal-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['principal-detailed-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-report'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-students'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    };

    const invalidateRegistrations = () => {
      queryClient.invalidateQueries({ queryKey: ['my-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    };

    const invalidateCourses = () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses'] });
      queryClient.invalidateQueries({ queryKey: ['my-courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      queryClient.invalidateQueries({ queryKey: ['faculty-course-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['admin-registrations'] });
    };

    const invalidateTimetable = () => {
      queryClient.invalidateQueries({ queryKey: ['timetable'] });
      queryClient.invalidateQueries({ queryKey: ['timetable-today'] });
    };

    socket.on('notification', handleIncoming);
    socket.on('attendanceMarked', invalidateAttendance);
    socket.on('attendanceUpdated', invalidateAttendance);
    socket.on('courseRegistrationCreated', invalidateRegistrations);
    socket.on('courseRegistrationUpdated', invalidateRegistrations);
    socket.on('coursesUpdated', invalidateCourses);
    socket.on('timetableUpdated', invalidateTimetable);

    socket.on('announcement', (a: { title?: string; content?: string }) => {
      if (a?.title) {
        showNotificationPopup('New announcement', a.content || a.title);
        queryClient.invalidateQueries({ queryKey: ['home-announcements'] });
        queryClient.invalidateQueries({ queryKey: ['announcements'] });
      }
    });

    socketRef.current = socket;
    setSocket(socket);

    const poll = setInterval(async () => {
      if (!initialized.current) return;
      try {
        const res = await notificationService.getAll();
        const list = res.data?.notifications ?? [];
        list.forEach((n: { _id: string; title: string; message: string; link?: string; isRead: boolean; category?: string }) => {
          if (!n.isRead && !seenIds.current.has(n._id)) {
            seenIds.current.add(n._id);
            showNotificationPopup(n.title, n.message, n.link);
            if (n.category === 'attendance') {
              invalidateAttendance();
            }
            if (n.category === 'courses') {
              invalidateRegistrations();
            }
          }
        });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
      } catch {
        /* ignore poll errors */
      }
    }, 45000);

    return () => {
      clearInterval(poll);
      socket.off('notification', handleIncoming);
      socket.off('attendanceMarked', invalidateAttendance);
      socket.off('attendanceUpdated', invalidateAttendance);
      socket.off('courseRegistrationCreated', invalidateRegistrations);
      socket.off('courseRegistrationUpdated', invalidateRegistrations);
      socket.off('coursesUpdated', invalidateCourses);
      socket.off('timetableUpdated', invalidateTimetable);
      socket.off('announcement');
      socket.disconnect();
      socketRef.current = null;
      setSocket(null);
    };
  }, [accessToken, user, queryClient]);

  return null;
}
