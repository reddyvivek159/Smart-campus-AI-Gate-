import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  theme: 'light';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    () => ({
      theme: 'light' as const,
      toggleTheme: () => {
        document.documentElement.classList.remove('dark');
      },
      setTheme: (_theme: 'light' | 'dark') => {
        document.documentElement.classList.remove('dark');
      },
    }),
    { name: 'smartcampus-theme' }
  )
);
