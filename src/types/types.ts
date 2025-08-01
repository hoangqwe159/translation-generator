// Translation types
export interface TranslationEntry {
    value: string;
    source: "human" | "ai";
}

export type Translations = Record<string, TranslationEntry>;

export interface TranslationConfig {
    translationDir: string;
    model: string;
}
