import {createSlice} from "@reduxjs/toolkit";

export const authSlice = createSlice({
    name: 'auth',
    initialState: null,
    reducers: {
        setUser: (_, action) => action.payload,
    }
})

export const {setUser} = authSlice.actions;

export default authSlice.reducer;