import type Customer from "@/types/Customer.ts";
import type SubscriptionLimits from "@/types/SubscriptionLimits.ts";


export function getSubscriptionLimits(customerData: Customer | null): SubscriptionLimits {
    const isPremium = customerData?.subscription?.status === "active"

    if (isPremium) {
        return {
            maxKeywords: Number.POSITIVE_INFINITY,
            maxSources: Number.POSITIVE_INFINITY,
            maxNotificationsPerDay: Number.POSITIVE_INFINITY,
            hasAds: false,
        }
    }

    return {
        maxKeywords: 5,
        maxSources: 10,
        maxNotificationsPerDay: 20,
        hasAds: true,
    }
}

export function canAddKeyword(currentCount: number, customerData: Customer | null): boolean {
    const limits = getSubscriptionLimits(customerData)
    return currentCount < limits.maxKeywords
}

export function canAddSource(currentCount: number, customerData: Customer | null): boolean {
    const limits = getSubscriptionLimits(customerData)
    return currentCount < limits.maxSources
}

export function canSendNotification(dailyCount: number, customerData: Customer | null): boolean {
    const limits = getSubscriptionLimits(customerData)
    return dailyCount < limits.maxNotificationsPerDay
}

export function isNotificationLimitReached(dailyCount: number, date: string, customerData: Customer | null): boolean {
    const today = new Date().toISOString().split("T")[0]

    // Reset count if it's a new day
    if (date !== today) {
        return false
    }

    return !canSendNotification(dailyCount, customerData)
}
