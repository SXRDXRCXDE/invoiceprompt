import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Client } from '../../types';
import { SEED_CLIENTS } from '../seedData';

export interface ClientsState {
  items: Client[];
  searchQuery: string;
}

export const initialClientsState: ClientsState = {
  items: SEED_CLIENTS,
  searchQuery: '',
};

const clientsSlice = createSlice({
  name: 'clients',
  initialState: initialClientsState,
  reducers: {
    addClient(state, action: PayloadAction<Client>) {
      state.items.unshift(action.payload);
    },
    updateClient(state, action: PayloadAction<Client>) {
      const index = state.items.findIndex((c) => c.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    deleteClient(state, action: PayloadAction<string>) {
      state.items = state.items.filter((c) => c.id !== action.payload);
    },
    setClientSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    resetClients(state) {
      state.items = SEED_CLIENTS;
      state.searchQuery = '';
    },
  },
});

export const { addClient, updateClient, deleteClient, setClientSearchQuery, resetClients } =
  clientsSlice.actions;

export default clientsSlice.reducer;
