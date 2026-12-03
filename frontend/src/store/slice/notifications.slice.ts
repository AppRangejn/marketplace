import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';

export type NotificationSeverity = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  severity: NotificationSeverity;
  message: string;
  title?: string;
}

interface NotificationsState {
  queue: AppNotification[];
}

const initialState: NotificationsState = { queue: [] };

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    notify: {
      reducer(state, { payload }: PayloadAction<AppNotification>) {
        state.queue.push(payload);
      },
      prepare: (notification: Omit<AppNotification, 'id'>) => ({
        payload: { id: nanoid(), ...notification },
      }),
    },
    dismissNotification(state, { payload }: PayloadAction<string>) {
      state.queue = state.queue.filter((n) => n.id !== payload);
    },
  },
  selectors: {
    selectCurrentNotification: (s) => s.queue[0] ?? null,
  },
});

export const { notify, dismissNotification } = notificationsSlice.actions;
export const { selectCurrentNotification } = notificationsSlice.selectors;
export default notificationsSlice;
