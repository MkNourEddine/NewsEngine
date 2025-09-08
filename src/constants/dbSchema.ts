export const COLLECTIONS = {
    ARTICLES: "articles",
    ARTICLES_GLOBAL: "articles_global",
    ARTICLES_ARCHIVE: "articles_archive",
    CUSTOMERS: "customers",
    SOURCES: "sources",
    STATISTICS: "statistics",
    TELEGRAM: "telegram",
    USERS: "users"
};

export const ARTICLE = {
    DATE: "date",
    DATE_PUB: "datePub",
    DATE_RECEIVED: "dateReceived",
    SECTION: "section",
    SOURCE: "source",
    TEXT: "text",
    THUMBNAIL: "thumbnail",
    TITLE: "title",
    TRAIL_TEXT: "trailText",
    URL: "url"
};

export const CUSTOMER = {
    STRIPE_CUSTOMER_ID: "stripeCustomerId"
};

export const SOURCE = {
    COLOR: "color",
    HOST: "host",
    ICON: "icon",
    ID: "id",
    LANG: "lang",
    NAME: "name",
    PRIORITY: "priority",
    URL: "url"
};

export const TELEGRAM = {
    LINKED: "linked",
    UID: "uid"
};

export const USER = {
    KEYWORDS: "keywords",
    SOURCES: "sources"
};

export const USER_KEYWORD = {
    KEYWORD: "keyword",
    PUSH_NOTIFICATION: "pushNotification"
};

export const USER_SOURCE = {
    ID: "id",
    NAME: "name",
    COLOR: "color",
    HOST: "host",
    ICON: "icon",
    LANG: "lang",
    PRIORITY: "priority",
    PUSH_NOTIFICATION: "pushNotification",
    URL: "url"
};

export const STATISTICS = {
    COUNTRY: "country",
    LANGUAGE: "language"
};

export enum Priority {
    PUBLIC = 1,
    DEFAULT = 2
}

export enum LANGUAGE {
    English = "English",
    Spanish = "Español",
    French = "Français",
    Arabic = "العربية"
}

export const LANGUAGE_MAP: Record<string, string> = {
    en: LANGUAGE.English,
    es: LANGUAGE.Spanish,
    fr: LANGUAGE.French,
    ar: LANGUAGE.Arabic
};
