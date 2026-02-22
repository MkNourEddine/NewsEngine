import {configureStore} from "@reduxjs/toolkit";
import articlesReducer from "./lib/repos/articlesSlice.ts";
import listStateReducer from "./lib/repos/listStateSlice.ts";
import realtimeReducer from "./lib/repos/realtimeSlice.ts";

export const store = configureStore({
    reducer: {
        articles: articlesReducer,
        listState: listStateReducer,
        realtimeArticles: realtimeReducer,
    },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
