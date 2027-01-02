import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ROUTES } from '../../routes';

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

interface BreadcrumbState {
  items: BreadcrumbItem[];
}

const initialState: BreadcrumbState = {
  items: [{ label: 'Home', path: ROUTES.HOME }],
};

const breadcrumbSlice = createSlice({
  name: 'breadcrumb',
  initialState,
  reducers: {
    setBreadcrumbs: (state, action: PayloadAction<BreadcrumbItem[]>) => {
      state.items = action.payload;
    },
    pushBreadcrumb: (state, action: PayloadAction<BreadcrumbItem>) => {
      state.items.push(action.payload);
    },
    popBreadcrumb: (state) => {
      state.items.pop();
    },
    clearBreadcrumbs: (state) => {
      state.items = initialState.items;
    },
  },
});

export const { setBreadcrumbs, pushBreadcrumb, popBreadcrumb, clearBreadcrumbs } =
  breadcrumbSlice.actions;
export default breadcrumbSlice.reducer;
