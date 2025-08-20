import {createSlice, createEntityAdapter} from "@reduxjs/toolkit";
import Article from "@/types/Article.ts";

const articlesAdapter = createEntityAdapter<Article>({
    sortComparer: (a, b) => b.dateReceived - a.dateReceived,
});

const articlesSlice = createSlice({
    name: "articles",
    initialState: articlesAdapter.getInitialState(),
    reducers: {
        upsertArticle: articlesAdapter.upsertOne,
        upsertArticles: articlesAdapter.upsertMany
    },
});

export const {
    upsertArticle,
    upsertArticles
} = articlesSlice.actions;

export default articlesSlice.reducer;

// Selectors
export const articlesSelectors = articlesAdapter.getSelectors(
    (state: { articles: ReturnType<typeof articlesSlice.reducer> }) => state.articles
);
