declare global {
    interface Window {
        adsbygoogle: unknown[];
        twq?: (...args: any[]) => void;
    }
}
export {};