import {configureStore} from '@reduxjs/toolkit';
import UserReducer from './slices/userSlice';


const store = configureStore({
  reducer: {
    user: UserReducer,

  },
});

export default store;
