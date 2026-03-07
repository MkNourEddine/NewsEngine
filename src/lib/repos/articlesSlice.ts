import {createSlice, createEntityAdapter, PayloadAction} from "@reduxjs/toolkit";
import Article from "@/types/Article.ts";

/** Maximum number of full article details kept in the store. */
const MAX_ARTICLES = 1000;

const articlesAdapter = createEntityAdapter<Article>();

const articlesSlice = createSlice({
    name: "articles",
    initialState: articlesAdapter.getInitialState(),
    reducers: {
        upsertArticles(state, action: PayloadAction<Article[]>) {
            articlesAdapter.upsertMany(state, action.payload);
            // Drop oldest articles beyond the cap
            if (state.ids.length > MAX_ARTICLES) {
                // FIFO: remove the earliest-inserted entries (front of the array)
                const idsToRemove = state.ids.slice(0, state.ids.length - MAX_ARTICLES);
                articlesAdapter.removeMany(state, idsToRemove as string[]);
            }
        },
    },
});

export const {
    upsertArticles
} = articlesSlice.actions;

export default articlesSlice.reducer;

// Selectors
export const articlesSelectors = articlesAdapter.getSelectors(
    (state: { articles: ReturnType<typeof articlesSlice.reducer> }) => state.articles
);
