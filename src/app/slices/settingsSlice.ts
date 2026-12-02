import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AppPreferences, ToastMessage } from '../../types';
import { SEED_PREFERENCES } from '../seedData';

export interface SettingsState {
  preferences: AppPreferences;
  sidebarCollapsed: boolean;
  toast: ToastMessage | null;
}

export const initialSettingsState: SettingsState = {
  preferences: SEED_PREFERENCES,
  sidebarCollapsed: false,
  toast: null,
};

const settingsSlice = createSlice({
  name: 'settings',
  initialState: initialSettingsState,
  reducers: {
    updatePreferences(state, action: PayloadAction<Partial<AppPreferences>>) {
      state.preferences = {
        ...state.preferences,
        ...action.payload,
      };
    },
    incrementInvoiceNumber(state) {
      state.preferences.nextInvoiceNumber += 1;
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action: PayloadAction<boolean>) {
      state.sidebarCollapsed = action.payload;
    },
    showToast(state, action: PayloadAction<ToastMessage>) {
      state.toast = action.payload;
    },
    dismissToast(state) {
      state.toast = null;
    },
    resetSettings(state) {
      state.preferences = SEED_PREFERENCES;
      state.sidebarCollapsed = false;
      state.toast = null;
    },
  },
});

export const {
  updatePreferences,
  incrementInvoiceNumber,
  toggleSidebar,
  setSidebarCollapsed,
  showToast,
  dismissToast,
  resetSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;
