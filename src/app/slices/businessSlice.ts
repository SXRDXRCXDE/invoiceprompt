import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { BusinessProfile } from '../../types';
import { SEED_BUSINESS_PROFILE } from '../seedData';

export interface BusinessState {
  profile: BusinessProfile;
}

export const initialBusinessState: BusinessState = {
  profile: SEED_BUSINESS_PROFILE,
};

const businessSlice = createSlice({
  name: 'business',
  initialState: initialBusinessState,
  reducers: {
    updateBusinessProfile(state, action: PayloadAction<Partial<BusinessProfile>>) {
      state.profile = {
        ...state.profile,
        ...action.payload,
      };
    },
    setBusinessLogo(state, action: PayloadAction<string | null>) {
      state.profile.logo = action.payload;
    },
    resetBusinessProfile(state) {
      state.profile = SEED_BUSINESS_PROFILE;
    },
  },
});

export const { updateBusinessProfile, setBusinessLogo, resetBusinessProfile } =
  businessSlice.actions;

export default businessSlice.reducer;
