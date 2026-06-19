import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../reducers/counters.js";

export default configureStore({
  reducer: {
    user: authReducer,
  },
});
