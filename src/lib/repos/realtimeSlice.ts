import {createSlice, PayloadAction} from "@reduxjs/toolkit";
import Article from "@/types/Article.ts";

/** Maximum number of articles kept in the realtime feed to prevent memory bloat. */
const MAX_ARTICLES = 60;

export interface RealtimeArticle extends Article {
    /** true for a few seconds after the article is first received in realtime */
    isNew?: boolean;
}

interface RealtimeState {
    articles: RealtimeArticle[];
    isListening: boolean;
}

const initialState: RealtimeState = {
    articles: [],
    isListening: false,
};

const realtimeSlice = createSlice({
    name: "realtimeArticles",
    initialState,
    reducers: {
        setInitialArticles(state, action: PayloadAction<Article[]>) {
            state.articles = action.payload
                .slice(0, MAX_ARTICLES)
                .map(a => ({...a, isNew: false}));
        },
        addRealtimeArticle(state, action: PayloadAction<Article>) {
            // Avoid duplicates
            if (state.articles.some(a => a.id === action.payload.id)) return;
            state.articles.unshift({...action.payload, isNew: true});
            // Drop oldest articles beyond the cap
            if (state.articles.length > MAX_ARTICLES) {
                state.articles = state.articles.slice(0, MAX_ARTICLES);
            }
        },
        clearNewFlag(state, action: PayloadAction<string>) {
            const article = state.articles.find(a => a.id === action.payload);
            if (article) article.isNew = false;
        },
        trimArticles(state, action: PayloadAction<number>) {
            if (state.articles.length > action.payload) {
                state.articles = state.articles.slice(0, action.payload);
            }
        },
        setListening(state, action: PayloadAction<boolean>) {
            state.isListening = action.payload;
        },
        clearRealtimeArticles(state) {
            state.articles = [];
            state.isListening = false;
        },
    },
});

export const {
    setInitialArticles,
    addRealtimeArticle,
    clearNewFlag,
    trimArticles,
    setListening,
    clearRealtimeArticles,
} = realtimeSlice.actions;

export default realtimeSlice.reducer;
