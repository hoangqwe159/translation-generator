import { translateMultipleKeys, translateSingleKey } from "./ai/translate";
import { readFile, writeFile, pathExists, readdir } from "fs-extra";
import path from "path";
import yaml from "yaml";
import { TranslationConfig, ensureTranslationDir } from "./config/config";

// Verbosity settings
interface VerbosityOptions {
    verbose?: boolean;
    quiet?: boolean;
}

// Logging functions that respect verbosity
function log(message: string, options: VerbosityOptions = {}): void {
    if (!options.quiet) {
        console.log(message);
    }
}

function verbose(message: string, options: VerbosityOptions = {}): void {
    if (options.verbose && !options.quiet) {
        console.log(`🔍 ${message}`);
    }
}

// Helper functions for file paths
function getTranslationsFile(config: TranslationConfig): string {
    const translationDir = path.resolve(config.translationDir);
    return path.join(translationDir, "translations.yaml");
}

function getEnglishFile(config: TranslationConfig): string {
    const translationDir = path.resolve(config.translationDir);
    return path.join(translationDir, "en.yaml");
}

function getLanguageFile(config: TranslationConfig, langCode: string): string {
    const translationDir = path.resolve(config.translationDir);
    return path.join(translationDir, `${langCode}.yaml`);
}

export async function addTranslationKey(
    key: string,
    english: string,
    description: string,
    config: TranslationConfig,
    options: VerbosityOptions = {},
): Promise<void> {
    verbose("Adding translation key...", options);

    // Ensure translation directory exists
    await ensureTranslationDir(config);

    const translationsFile = getTranslationsFile(config);
    const translations = await readYaml(translationsFile);
    translations[key] = description;

    await writeYaml(translationsFile, translations);
    verbose("Updated translations.yaml with key description", options);

    const translationDir = path.resolve(config.translationDir);
    const allFiles = await readdir(translationDir);
    const langFiles = allFiles.filter((f: string) => f.endsWith(".yaml") && f !== "translations.yaml");
    const langCodes = langFiles.map((f: string) => f.replace(".yaml", ""));

    verbose(`Found ${langCodes.length} language files: ${langCodes.join(", ")}`, options);

    const aiResult = await translateSingleKey(langCodes, key, english, description, config.model);

    for (const langFile of langFiles) {
        const langCode = langFile.replace(".yaml", "");
        const langPath = getLanguageFile(config, langCode);
        const langData = await readYaml(langPath);

        langData[key] = aiResult[langCode];
        await writeYaml(langPath, langData);
        verbose(`Updated ${langCode}.yaml with translated value`, options);
    }
}

export async function addLanguage(
    langCode: string,
    config: TranslationConfig,
    options: VerbosityOptions = {},
): Promise<void> {
    const langPath = getLanguageFile(config, langCode);

    if (await pathExists(langPath)) {
        log(`Language file ${langCode}.yaml already exists.`, options);
        return;
    }

    const translationsPath = getTranslationsFile(config);
    const enFile = getEnglishFile(config);

    if (!(await pathExists(translationsPath))) {
        log("No translations.yaml found. Please run 'init' command first.", options);
        return;
    }

    verbose(`Reading translations from ${translationsPath}`, options);
    const translations = (await readYaml(translationsPath)) as Record<string, string>;
    const enTranslations = (await readYaml(enFile)) as Record<string, { value: string; source: string }>;

    verbose(`Translating content to ${langCode} using model ${config.model}`, options);

    // Convert translations to the format expected by translateMultipleKeys
    const result = await translateMultipleKeys(langCode, enTranslations, translations, config.model);

    const newLangData: Record<string, { value: string; source: string }> = {};
    for (const key of Object.keys(result)) {
        newLangData[key] = {
            value: result[key].value,
            source: result[key].source || "ai",
        };
    }

    await writeYaml(langPath, newLangData);
    log(`Created ${langCode}.yaml with translated content.`, options);
}

export async function deleteTranslationKey(
    key: string,
    config: TranslationConfig,
    options: VerbosityOptions = {},
): Promise<void> {
    const translationsPath = getTranslationsFile(config);

    if (!(await pathExists(translationsPath))) {
        log("No translations.yaml found. Please run 'init' command first.", options);
        return;
    }

    verbose(`Reading translations from ${translationsPath}`, options);
    const translations = (await readYaml(translationsPath)) as Record<string, string>;

    if (!(key in translations)) {
        log(`Key "${key}" not found in translations.yaml`, options);
        return;
    }

    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete translations[key];
    await writeYaml(translationsPath, translations);
    verbose(`Deleted key "${key}" from translations.yaml`, options);

    const langFiles = await readdir(path.dirname(translationsPath));
    const yamlFiles = langFiles.filter(f => f.endsWith(".yaml") && f !== "translations.yaml");

    for (const langFile of yamlFiles) {
        const langCode = langFile.replace(".yaml", "");
        const langPath = getLanguageFile(config, langCode);
        const langData = (await readYaml(langPath)) as Record<string, any>;

        if (key in langData) {
            // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
            delete langData[key];
            await writeYaml(langPath, langData);
            verbose(`Deleted key "${key}" from ${langCode}.yaml`, options);
        }
    }

    log(`Successfully deleted translation key "${key}" from all language files.`, options);
}

async function readYaml(filePath: string): Promise<Record<string, unknown>> {
    if (!(await pathExists(filePath))) return {};
    const content = await readFile(filePath, "utf8");
    return yaml.parse(content) as Record<string, unknown>;
}

async function writeYaml(filePath: string, data: Record<string, unknown>): Promise<void> {
    const content = yaml.stringify(data, { lineWidth: 1000, indent: 4 });
    await writeFile(filePath, content, "utf8");
}
