import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { notificationService } from '@/services';
import { showNotificationPopup } from '@/store/toastStore';

const socketBaseUrl =
  import.meta.env.VITE_API_URL?.replace(/\/api\/v1\/?$/, '') || 'http://localhost:5000';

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

    const socket = io(socketBaseUrl, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socket.on('notification', handleIncoming);

    socket.on('announcement', (a: { title?: string; content?: string }) => {
      if (a?.title) {
        showNotificationPopup('New announcement', a.content || a.title);
        queryClient.invalidateQueries({ queryKey: ['home-announcements'] });
      }
    });

    socketRef.current = socket;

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
              queryClient.invalidateQueries({ queryKey: ['my-attendance'] });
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
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken, user, queryClient]);

  return null;
}
