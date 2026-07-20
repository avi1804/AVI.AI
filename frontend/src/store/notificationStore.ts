import { create } from 'zustand';

interface NotificationState {
  message: string | null;
  type: 'error' | 'success' | 'info';
  showNotification: (message: string, type?: 'error' | 'success' | 'info') => void;
  clearNotification: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => {
  let timeoutId: any;

  return {
    message: null,
    type: 'error',
    showNotification: (message, type = 'error') => {
      set({ message, type });

      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        set({ message: null });
      }, 4000); // Clear after 4 seconds
    },
    clearNotification: () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      set({ message: null });
    },
  };
});
