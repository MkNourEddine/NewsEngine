export default interface User {
    email?: string
    displayName?: string
    photoURL?: string
    isAnonymous?: boolean
    sources?: Record<string, any>
    keywords?: Record<string, any>
    dailyCount?: {
        count?: number
        date?: string
    }
}