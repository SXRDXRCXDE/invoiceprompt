import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DemoAccount, UserProfile } from '../../types';
import { SEED_DEMO_ACCOUNTS, SEED_DEMO_USER } from '../seedData';

/**
 * Frontend-only demonstration authentication state.
 * Clearly separated from production authentication — never provides backend security.
 */
export interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isDemoSession: boolean;
  demoAccounts: DemoAccount[];
  authError: string | null;
}

export const initialAuthState: AuthState = {
  user: null,
  isAuthenticated: false,
  isDemoSession: true,
  demoAccounts: SEED_DEMO_ACCOUNTS,
  authError: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    loginDemoUser(state) {
      state.user = SEED_DEMO_USER;
      state.isAuthenticated = true;
      state.isDemoSession = true;
      state.authError = null;
    },
    loginWithCredentials(state, action: PayloadAction<{ email: string; password: string }>) {
      const normalizedEmail = action.payload.email.trim().toLowerCase();
      const matched = state.demoAccounts.find(
        (account) =>
          account.email.toLowerCase() === normalizedEmail &&
          account.password === action.payload.password
      );

      if (!matched) {
        state.authError =
          'No matching demo account found for that email and password. Use "Continue as Demo User" or create a new demo account.';
        return;
      }

      state.user = {
        id: matched.id,
        name: matched.name,
        email: matched.email,
        avatar: matched.avatar,
      };
      state.isAuthenticated = true;
      state.isDemoSession = true;
      state.authError = null;
    },
    registerDemoAccount(
      state,
      action: PayloadAction<{ id: string; name: string; email: string; password: string }>
    ) {
      const normalizedEmail = action.payload.email.trim().toLowerCase();
      const existing = state.demoAccounts.find(
        (account) => account.email.toLowerCase() === normalizedEmail
      );

      if (existing) {
        state.authError = 'A demo account with this email already exists. Please sign in instead.';
        return;
      }

      const newAccount: DemoAccount = {
        id: action.payload.id,
        name: action.payload.name.trim(),
        email: normalizedEmail,
        password: action.payload.password,
        avatar: null,
      };

      state.demoAccounts.push(newAccount);
      state.user = {
        id: newAccount.id,
        name: newAccount.name,
        email: newAccount.email,
        avatar: newAccount.avatar,
      };
      state.isAuthenticated = true;
      state.isDemoSession = true;
      state.authError = null;
    },
    logout(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.authError = null;
    },
    updateUserProfile(state, action: PayloadAction<Partial<UserProfile>>) {
      if (!state.user) return;
      state.user = {
        ...state.user,
        ...action.payload,
      };
    },
    clearAuthError(state) {
      state.authError = null;
    },
  },
});

export const {
  loginDemoUser,
  loginWithCredentials,
  registerDemoAccount,
  logout,
  updateUserProfile,
  clearAuthError,
} = authSlice.actions;

export default authSlice.reducer;
