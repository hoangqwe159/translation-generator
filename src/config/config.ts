import { readFile, writeFile, pathExists, ensureDir } from "fs-extra";
import path from "path";

export interface TranslationConfig {
    translationDir: string;
    model: string;
}

export const DEFAULT_CONFIG: TranslationConfig = {
    translationDir: "./src/translations",
    model: "gpt-4o",
};

const CONFIG_FILE_NAME = "translation.config.json";

// Simple verbose logging (since we can't import from main.ts due to circular dependency)
function verbose(message: string): void {
    // For now, we'll just use console.log for verbose messages
    // In a more sophisticated setup, you'd use a proper logger
    if (process.env.VERBOSE === "true") {
        console.log(message);
    }
}

/**
 * Get the current working directory (where user is running the command)
 * @returns Absolute path to the current working directory
 */
function getCurrentWorkingDir(): string {
    return process.cwd();
}

/**
 * Load configuration from JSON file
 * @param configPath Optional path to config file, defaults to translation.config.json in current directory
 * @returns TranslationConfig object
 */
export async function loadConfig(configPath?: string): Promise<TranslationConfig> {
    const configFilePath = configPath || path.resolve(getCurrentWorkingDir(), CONFIG_FILE_NAME);
    verbose(`📁 Loading config from: ${configFilePath}`);
    try {
        if (await pathExists(configFilePath)) {
            const configContent = await readFile(configFilePath, "utf8");
            const parsedConfig = JSON.parse(configContent) as Partial<TranslationConfig>;

            // Merge with defaults to ensure all required fields are present
            const config = mergeConfig(DEFAULT_CONFIG, parsedConfig);

            verbose(`📁 Loaded config from: ${configFilePath}`);
            verbose(`   Translation dir: ${config.translationDir}`);
            verbose(`   AI model: ${config.model}`);

            return config;
        }

        verbose(`📁 Config file not found, using defaults`);
        return DEFAULT_CONFIG;
    } catch (error) {
        console.warn(`⚠️ Failed to load config from ${configFilePath}:`, error);
        verbose(`📁 Using default configuration`);
        return DEFAULT_CONFIG;
    }
}

/**
 * Save configuration to JSON file
 * @param config TranslationConfig to save
 * @param configPath Optional path to config file, defaults to current directory
 */
export async function saveConfig(config: TranslationConfig, configPath?: string): Promise<void> {
    const configFilePath = configPath || path.resolve(getCurrentWorkingDir(), CONFIG_FILE_NAME);

    try {
        // Ensure directory exists
        await ensureDir(path.dirname(configFilePath));

        const configJson = JSON.stringify(config, null, 2);
        await writeFile(configFilePath, configJson, "utf8");

        verbose(`💾 Saved config to: ${configFilePath}`);
    } catch (error) {
        console.error(`❌ Failed to save config to ${configFilePath}:`, error);
        throw error;
    }
}

/**
 * Merge base configuration with overrides
 * @param baseConfig Base configuration
 * @param overrides Partial configuration to override base
 * @returns Merged configuration
 */
export function mergeConfig(baseConfig: TranslationConfig, overrides: Partial<TranslationConfig>): TranslationConfig {
    return {
        translationDir: overrides.translationDir ?? baseConfig.translationDir,
        model: overrides.model ?? baseConfig.model,
    };
}

/**
 * Resolve translation directory path (can be relative or absolute)
 * @param config TranslationConfig
 * @returns Absolute path to translation directory
 */
export function resolveTranslationDir(config: TranslationConfig): string {
    if (path.isAbsolute(config.translationDir)) {
        return config.translationDir;
    }
    // If relative, resolve relative to the current working directory
    return path.resolve(getCurrentWorkingDir(), config.translationDir);
}

/**
 * Ensure translation directory exists, create if it doesn't
 * @param config TranslationConfig
 * @returns Absolute path to translation directory
 */
export async function ensureTranslationDir(config: TranslationConfig): Promise<string> {
    const translationDir = resolveTranslationDir(config);

    try {
        await ensureDir(translationDir);
        console.log(`📁 Translation directory ready: ${translationDir}`);
        return translationDir;
    } catch (error) {
        console.error(`❌ Failed to create translation directory: ${translationDir}`, error);
        throw error;
    }
}
