import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface TeamState {
  selectedAgentId: string | null;
  viewMode: 'grid' | 'list';
}

const initialState: TeamState = {
  selectedAgentId: null,
  viewMode: 'grid',
};

const teamSlice = createSlice({
  name: 'team',
  initialState,
  reducers: {
    setSelectedAgent: (state, action: PayloadAction<string | null>) => {
      state.selectedAgentId = action.payload;
    },
    setViewMode: (state, action: PayloadAction<'grid' | 'list'>) => {
      state.viewMode = action.payload;
    },
    resetTeam: () => initialState,
  },
});

export const { setSelectedAgent, setViewMode, resetTeam } = teamSlice.actions;
export default teamSlice.reducer;
