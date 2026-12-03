import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { AuthResponse, User } from '../../types';
import { refreshAccessToken } from '../api/session';

export type SessionStatus = 'idle' | 'restoring' | 'authenticated' | 'guest';

export interface AuthState {
  accessToken: string | null;
  user: User | null;
  status: SessionStatus;
}

const initialState: AuthState = {
  accessToken: null,
  user: null,
  status: 'idle',
};

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  () => refreshAccessToken(),
  {
    condition: (_arg, { getState }) =>
      (getState() as { auth: AuthState }).auth.status === 'idle',
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    credentialsReceived(state, { payload }: PayloadAction<AuthResponse>) {
      state.accessToken = payload.accessToken;
      state.user = payload.user;
      state.status = 'authenticated';
    },
    loggedOut(state) {
      state.accessToken = null;
      state.user = null;
      state.status = 'guest';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.pending, (state) => {
        state.status = 'restoring';
      })
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.accessToken = payload?.accessToken ?? null;
        state.user = payload?.user ?? null;
        state.status = payload ? 'authenticated' : 'guest';
      })
      .addCase(restoreSession.rejected, (state) => {
        state.status = 'guest';
      });
  },
  selectors: {
    selectAccessToken: (s) => s.accessToken,
    selectCurrentUser: (s) => s.user,
    selectSessionStatus: (s) => s.status,
    selectIsAuthenticated: (s) => s.status === 'authenticated',
    selectIsAdmin: (s) => s.user?.role === 'ADMIN',
    selectIsCustomer: (s) => s.user?.role === 'CUSTOMER',
  },
});

export const { credentialsReceived, loggedOut } = authSlice.actions;
export const {
  selectAccessToken,
  selectCurrentUser,
  selectSessionStatus,
  selectIsAuthenticated,
  selectIsAdmin,
  selectIsCustomer,
} = authSlice.selectors;
export default authSlice;
