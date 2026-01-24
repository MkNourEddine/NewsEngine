import {configureStore} from "@reduxjs/toolkit";
import articlesReducer from "./lib/repos/articlesSlice.ts";
import listStateReducer from "./lib/repos/listStateSlice.ts";

export const store = configureStore({
    reducer: {
        articles: articlesReducer,
        listState: listStateReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
