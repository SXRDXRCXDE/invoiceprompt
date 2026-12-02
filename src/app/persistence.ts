import type {
  AppPreferences,
  BusinessProfile,
  Client,
  DemoAccount,
  Invoice,
  UserProfile,
} from '../types';
import {
  SEED_BUSINESS_PROFILE,
  SEED_CLIENTS,
  SEED_DEMO_ACCOUNTS,
  SEED_INVOICES,
  SEED_PREFERENCES,
} from './seedData';

export const STORAGE_KEY = 'prompttoinvoice_state_v1';

export interface PersistedState {
  invoices: {
    items: Invoice[];
  };
  clients: {
    items: Client[];
  };
  business: {
    profile: BusinessProfile;
  };
  settings: {
    preferences: AppPreferences;
    sidebarCollapsed: boolean;
  };
  auth: {
    user: UserProfile | null;
    isAuthenticated: boolean;
    isDemoSession: boolean;
    demoAccounts: DemoAccount[];
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function getDefaultPersistedState(): PersistedState {
  return {
    invoices: {
      items: SEED_INVOICES,
    },
    clients: {
      items: SEED_CLIENTS,
    },
    business: {
      profile: SEED_BUSINESS_PROFILE,
    },
    settings: {
      preferences: SEED_PREFERENCES,
      sidebarCollapsed: false,
    },
    auth: {
      user: null,
      isAuthenticated: false,
      isDemoSession: true,
      demoAccounts: SEED_DEMO_ACCOUNTS,
    },
  };
}

export function loadPersistedState(): PersistedState {
  const fallback = getDefaultPersistedState();
  const storage = getStorage();
  if (!storage) return fallback;

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;

    return {
      invoices: {
        items: Array.isArray(parsed.invoices?.items) ? parsed.invoices.items : fallback.invoices.items,
      },
      clients: {
        items: Array.isArray(parsed.clients?.items) ? parsed.clients.items : fallback.clients.items,
      },
      business: {
        profile: parsed.business?.profile
          ? { ...fallback.business.profile, ...parsed.business.profile }
          : fallback.business.profile,
      },
      settings: {
        preferences: parsed.settings?.preferences
          ? { ...fallback.settings.preferences, ...parsed.settings.preferences }
          : fallback.settings.preferences,
        sidebarCollapsed:
          typeof parsed.settings?.sidebarCollapsed === 'boolean'
            ? parsed.settings.sidebarCollapsed
            : fallback.settings.sidebarCollapsed,
      },
      auth: {
        user: parsed.auth?.user ?? fallback.auth.user,
        isAuthenticated: Boolean(parsed.auth?.isAuthenticated && parsed.auth?.user),
        isDemoSession:
          typeof parsed.auth?.isDemoSession === 'boolean'
            ? parsed.auth.isDemoSession
            : fallback.auth.isDemoSession,
        demoAccounts:
          Array.isArray(parsed.auth?.demoAccounts) && parsed.auth.demoAccounts.length > 0
            ? parsed.auth.demoAccounts
            : fallback.auth.demoAccounts,
      },
    };
  } catch {
    return fallback;
  }
}

/**
 * Persists only durable domain & user configuration data.
 * Transient UI state (AI loading, errors, search queries, filters, toasts)
 * is intentionally excluded.
 */
export function extractPersistedState(state: PersistedState): PersistedState {
  return {
    invoices: {
      items: state.invoices.items,
    },
    clients: {
      items: state.clients.items,
    },
    business: {
      profile: state.business.profile,
    },
    settings: {
      preferences: state.settings.preferences,
      sidebarCollapsed: state.settings.sidebarCollapsed,
    },
    auth: {
      user: state.auth.user,
      isAuthenticated: state.auth.isAuthenticated,
      isDemoSession: state.auth.isDemoSession,
      demoAccounts: state.auth.demoAccounts,
    },
  };
}

export function savePersistedState(state: PersistedState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const cleanSubset = extractPersistedState(state);
    storage.setItem(STORAGE_KEY, JSON.stringify(cleanSubset));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function clearPersistedState(): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
