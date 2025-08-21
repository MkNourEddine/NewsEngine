export default interface Article {
    id?: string;
    title: string;
    trailText?: string;
    text?: string;
    thumbnail?: string;
    date?: string;
    datePub?: string;
    dateReceived: number;
    source: string;
    sourceId: string;
    url: string;
    section?: string;
    author?: string;
}