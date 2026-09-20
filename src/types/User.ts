export interface UserSourcePreference {
    id?: string;
    pushNotification?: boolean;
    [key: string]: any;
}

export default interface User {
    email?: string
    displayName?: string
    photoURL?: string
    isAnonymous?: boolean
    sources?: Record<string, UserSourcePreference>
    keywords?: Record<string, any>
    dailyCount?: {
        count?: number
        date?: string
    }
}