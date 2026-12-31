import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import breadcrumbReducer from './slices/breadcrumbSlice';
import workReducer from './slices/workSlice';
import teamReducer from './slices/teamSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    breadcrumb: breadcrumbReducer,
    work: workReducer,
    team: teamReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
