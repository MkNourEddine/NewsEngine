export default interface Customer {
    stripeCustomerId?: string;
    checkoutSessions?: Record<string, CheckoutSession>;
    subscription?: Subscription;
}

interface CheckoutSession {
    createdAt?: number;
    status?: string;
    updatedAt?: number;
}

interface Subscription {
    status?: string;
    expires?: number | null;
    updatedAt?: number;
}
