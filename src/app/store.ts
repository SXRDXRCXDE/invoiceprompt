import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { loadPersistedState, savePersistedState, type PersistedState } from './persistence';
import authReducer, { initialAuthState } from './slices/authSlice';
import businessReducer, { initialBusinessState } from './slices/businessSlice';
import clientsReducer, { initialClientsState } from './slices/clientsSlice';
import invoicesReducer, { initialInvoicesState } from './slices/invoicesSlice';
import settingsReducer, { initialSettingsState } from './slices/settingsSlice';

const rootReducer = combineReducers({
  invoices: invoicesReducer,
  clients: clientsReducer,
  business: businessReducer,
  settings: settingsReducer,
  auth: authReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

function buildPreloadedState(persisted: PersistedState): RootState {
  return {
    invoices: {
      ...initialInvoicesState,
      items: persisted.invoices.items,
    },
    clients: {
      ...initialClientsState,
      items: persisted.clients.items,
    },
    business: {
      ...initialBusinessState,
      profile: persisted.business.profile,
    },
    settings: {
      ...initialSettingsState,
      preferences: persisted.settings.preferences,
      sidebarCollapsed: persisted.settings.sidebarCollapsed,
    },
    auth: {
      ...initialAuthState,
      user: persisted.auth.user,
      isAuthenticated: persisted.auth.isAuthenticated,
      isDemoSession: persisted.auth.isDemoSession,
      demoAccounts: persisted.auth.demoAccounts,
    },
  };
}

export function createAppStore(customPreloadedState?: Partial<RootState>) {
  const persisted = loadPersistedState();
  const baseState = buildPreloadedState(persisted);

  return configureStore({
    reducer: rootReducer,
    preloadedState: customPreloadedState
      ? { ...baseState, ...customPreloadedState }
      : baseState,
  });
}

export const store = createAppStore();

store.subscribe(() => {
  savePersistedState(store.getState());
});

export type AppStore = ReturnType<typeof createAppStore>;
export type AppDispatch = AppStore['dispatch'];
