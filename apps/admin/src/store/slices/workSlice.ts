import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface WorkState {
  selectedEpicId: string | null;
  selectedStoryId: string | null;
  filterStatus: string | null;
  sortBy: 'date' | 'priority';
}

const initialState: WorkState = {
  selectedEpicId: null,
  selectedStoryId: null,
  filterStatus: null,
  sortBy: 'date',
};

const workSlice = createSlice({
  name: 'work',
  initialState,
  reducers: {
    setSelectedEpic: (state, action: PayloadAction<string | null>) => {
      state.selectedEpicId = action.payload;
    },
    setSelectedStory: (state, action: PayloadAction<string | null>) => {
      state.selectedStoryId = action.payload;
    },
    setFilterStatus: (state, action: PayloadAction<string | null>) => {
      state.filterStatus = action.payload;
    },
    setSortBy: (state, action: PayloadAction<'date' | 'priority'>) => {
      state.sortBy = action.payload;
    },
    resetWork: () => initialState,
  },
});

export const { setSelectedEpic, setSelectedStory, setFilterStatus, setSortBy, resetWork } =
  workSlice.actions;
export default workSlice.reducer;
