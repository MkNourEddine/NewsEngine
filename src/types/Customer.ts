export default interface Customer {
    stripeCustomerId?: string
    subscription?: {
        status?: string;
        expires?: number | null;
        updatedAt?: number;
    }
}