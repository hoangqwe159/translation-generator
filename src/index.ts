// Export the main functions that can be used as a library
export { addTranslationKey, addLanguage, deleteTranslationKey } from "./translation-manager";
export { loadConfig, saveConfig, mergeConfig, resolveTranslationDir, ensureTranslationDir } from "./config/config";
export { translateSingleKey, translateMultipleKeys } from "./ai/translate";
export type { TranslationConfig } from "./config/config";

// For programmatic usage
export const version = "1.0.0";
