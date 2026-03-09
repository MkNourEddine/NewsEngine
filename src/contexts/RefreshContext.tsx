import React, {createContext, useCallback, useContext, useEffect, useState} from "react";

interface RefreshState {
    onRefresh: (() => void) | null;
    isLoading: boolean;
}

interface RefreshContextType extends RefreshState {
    registerRefresh: (handler: () => void, isLoading: boolean) => void;
    unregisterRefresh: () => void;
}

const RefreshContext = createContext<RefreshContextType>({
    onRefresh: null,
    isLoading: false,
    registerRefresh: () => {
    },
    unregisterRefresh: () => {
    },
});

export const RefreshProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const [state, setState] = useState<RefreshState>({onRefresh: null, isLoading: false});

    const registerRefresh = useCallback((handler: () => void, isLoading: boolean) => {
        setState({onRefresh: handler, isLoading});
    }, []);

    const unregisterRefresh = useCallback(() => {
        setState({onRefresh: null, isLoading: false});
    }, []);

    return (
        <RefreshContext.Provider value={{...state, registerRefresh, unregisterRefresh}}>
            {children}
        </RefreshContext.Provider>
    );
};

/**
 * Hook for data pages to register their refresh handler.
 * Pass null handler to disable refresh (e.g. SearchPage when not in classic mode).
 * Auto-unregisters on unmount.
 */
export const useRegisterRefresh = (handler: (() => void) | null, isLoading: boolean) => {
    const {registerRefresh, unregisterRefresh} = useContext(RefreshContext);

    useEffect(() => {
        if (handler) {
            registerRefresh(handler, isLoading);
        } else {
            unregisterRefresh();
        }
        return () => unregisterRefresh();
    }, [handler, isLoading, registerRefresh, unregisterRefresh]);
};

/**
 * Hook for the FloatingActions component to access the current refresh state.
 */
export const useRefresh = () => {
    const {onRefresh, isLoading} = useContext(RefreshContext);
    return {onRefresh, isLoading};
};
