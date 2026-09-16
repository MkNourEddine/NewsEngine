import {createSlice, PayloadAction} from "@reduxjs/toolkit";

// State for a single list (Index, Notifications tab, Search query)
export interface ListState {
    articleIds: string[];
    lastDateReceived: number | null;
    firstDateReceived: number | null;
    hasMore: boolean;
    scrollPosition: number;
    lastUpdated: number;
    isSmartSearch?: boolean;
    smartSearchQuery?: string;
    smartSearchSettings?: {
        maxResults: number;
        recencyIndex: number;
    };
}

// Initial state for a new/empty list
const emptyListState: ListState = {
    articleIds: [],
    lastDateReceived: null,
    firstDateReceived: null,
    hasMore: true,
    scrollPosition: 0,
    lastUpdated: 0,
};

// Map of page keys to their list states
interface ListStateMap {
    [key: string]: ListState;
}

interface ListStateSliceState {
    lists: ListStateMap;
}

const initialState: ListStateSliceState = {
    lists: {},
};

// Staleness threshold: 60 minutes
const STALE_THRESHOLD_MS = 60 * 60 * 1000;

const listStateSlice = createSlice({
    name: "listState",
    initialState,
    reducers: {
        // Save full list state for a page
        setListState: (
            state,
            action: PayloadAction<{ pageKey: string; listState: Omit<ListState, "lastUpdated"> }>
        ) => {
            const {pageKey, listState} = action.payload;
            state.lists[pageKey] = {
                ...listState,
                lastUpdated: Date.now(),
            };
        },

        // Clear list state for a page (e.g., when sources change)
        clearListState: (state, action: PayloadAction<string>) => {
            delete state.lists[action.payload];
        },

        // Update only scroll position (debounced from scroll listener)
        setScrollPosition: (
            state,
            action: PayloadAction<{ pageKey: string; scrollPosition: number }>
        ) => {
            const {pageKey, scrollPosition} = action.payload;
            if (state.lists[pageKey]) {
                state.lists[pageKey].scrollPosition = scrollPosition;
                state.lists[pageKey].lastUpdated = Date.now();
            }
        },

        // Clear all list states (useful for global refresh)
        clearAllListStates: (state) => {
            state.lists = {};
        },
    },
});

export const {
    setListState,
    clearListState,
    setScrollPosition,
    clearAllListStates,
} = listStateSlice.actions;

export default listStateSlice.reducer;

// Selectors
export const selectListState = (state: { listState: ListStateSliceState }, pageKey: string): ListState | null => {
    const listState = state.listState.lists[pageKey];
    if (!listState) return null;

    // Check staleness
    const isStale = Date.now() - listState.lastUpdated > STALE_THRESHOLD_MS;
    if (isStale) return null;

    return listState;
};

export const selectScrollPosition = (state: { listState: ListStateSliceState }, pageKey: string): number => {
    return state.listState.lists[pageKey]?.scrollPosition ?? 0;
};

// Helper to check if state exists and is fresh
export const isListStateFresh = (state: { listState: ListStateSliceState }, pageKey: string): boolean => {
    const listState = state.listState.lists[pageKey];
    if (!listState) return false;
    return Date.now() - listState.lastUpdated <= STALE_THRESHOLD_MS;
};
