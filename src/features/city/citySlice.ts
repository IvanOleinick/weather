import {createSlice, type PayloadAction} from '@reduxjs/toolkit';

const citySlice = createSlice({
    name: 'city',
    initialState: '',
    reducers: {
        setCity: (_state, action: PayloadAction<string>) =>
            action.payload.trim().replace(/\s+/g, ' ').toLowerCase(),
    },
});

export const {setCity} = citySlice.actions;
export default citySlice.reducer;
