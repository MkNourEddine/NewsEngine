export default interface Source {
    id: string;
    name: string;
    icon?: string;
    color?: string;
    lang?: string;
    url?: string;
    host?: string;
    priority?: number;
    pushNotification?: boolean;
    createdAt?: number;
}
