#!/usr/bin/env node
import { subcommands, command, positional, string, run, option, optional, flag } from "cmd-ts";
import { addTranslationKey, addLanguage, deleteTranslationKey } from "./translation-manager";
import { loadConfig, saveConfig, mergeConfig, TranslationConfig } from "./config/config";
import { readFileSync } from "fs";
import { join } from "path";

// Get package.json version
const packageJson = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8")) as {
    name: string;
    version: string;
};
const { name, version } = packageJson;

// Global options that can be used across all commands
const globalOptions = {
    dir: option({
        type: optional(string),
        long: "dir",
        description: "Translation directory path",
    }),
    model: option({
        type: optional(string),
        long: "model",
        description: "AI model to use (e.g., gpt-4o, gpt-3.5-turbo)",
    }),
    verbose: flag({
        long: "verbose",
        short: "v",
        description: "Show detailed output",
    }),
    quiet: flag({
        long: "quiet",
        short: "q",
        description: "Minimal output",
    }),
};

// Set global verbosity
let isVerbose = false;
let isQuiet = false;

function log(message: string): void {
    if (!isQuiet) {
        console.log(message);
    }
}

function verbose(message: string): void {
    if (isVerbose && !isQuiet) {
        console.log(`🔍 ${message}`);
    }
}

// Helper function to get configuration with CLI overrides
async function getConfig(cliOptions: {
    dir?: string;
    model?: string;
    verbose?: boolean;
    quiet?: boolean;
}): Promise<TranslationConfig> {
    isVerbose = cliOptions.verbose || false;
    isQuiet = cliOptions.quiet || false;

    verbose("Loading configuration...");
    const baseConfig = await loadConfig();
    const config = mergeConfig(baseConfig, {
        translationDir: cliOptions.dir,
        model: cliOptions.model,
    });

    // Save updated config if any CLI options were provided
    if (cliOptions.dir !== undefined || cliOptions.model !== undefined) {
        verbose("Saving updated configuration...");
        await saveConfig(config);
    }

    return config;
}

const keyAddCmd = command({
    name: "add",
    description: "Add a new translation key",
    args: {
        key: positional({ type: string, displayName: "key" }),
        english: positional({ type: string, displayName: "english_text" }),
        description: positional({ type: string, displayName: "description" }),
        ...globalOptions,
    },
    handler: async args => {
        try {
            const config = await getConfig({
                dir: args.dir,
                model: args.model,
                verbose: args.verbose,
                quiet: args.quiet,
            });
            await addTranslationKey(args.key, args.english, args.description, config, {
                verbose: args.verbose,
                quiet: args.quiet,
            });
            log(`✅ Added translation key: ${args.key}`);
        } catch (error) {
            console.error("❌ Failed to add translation key:", error);
            process.exit(1);
        }
    },
});

const keyDeleteCmd = command({
    name: "delete",
    description: "Delete a translation key",
    args: {
        key: positional({ type: string, displayName: "key" }),
        ...globalOptions,
    },
    handler: async args => {
        try {
            const config = await getConfig({
                dir: args.dir,
                model: args.model,
                verbose: args.verbose,
                quiet: args.quiet,
            });
            await deleteTranslationKey(args.key, config, {
                verbose: args.verbose,
                quiet: args.quiet,
            });
            log(`✅ Deleted translation key: ${args.key}`);
        } catch (error) {
            console.error("❌ Failed to delete translation key:", error);
            process.exit(1);
        }
    },
});

const keyCmd = subcommands({
    name: "key",
    description: "Manage translation keys",
    cmds: {
        add: keyAddCmd,
        delete: keyDeleteCmd,
    },
});

const langAddCmd = command({
    name: "add",
    description: "Add a new language",
    args: {
        langCode: positional({ type: string, displayName: "language_code" }),
        ...globalOptions,
    },
    handler: async args => {
        try {
            const config = await getConfig({
                dir: args.dir,
                model: args.model,
                verbose: args.verbose,
                quiet: args.quiet,
            });
            await addLanguage(args.langCode, config, {
                verbose: args.verbose,
                quiet: args.quiet,
            });
            log(`✅ Added language: ${args.langCode}`);
        } catch (error) {
            console.error("❌ Failed to add language:", error);
            process.exit(1);
        }
    },
});

const langCmd = subcommands({
    name: "lang",
    description: "Manage languages",
    cmds: {
        add: langAddCmd,
    },
});

// Init command to set up configuration
const initCmd = command({
    name: "init",
    description: "Initialize translation configuration",
    args: {
        ...globalOptions,
    },
    handler: async args => {
        try {
            const config = await getConfig({
                dir: args.dir,
                model: args.model,
                verbose: args.verbose,
                quiet: args.quiet,
            });
            log("🎉 Translation configuration initialized!");
            log(`📁 Translation directory: ${config.translationDir}`);
            log(`🤖 AI model: ${config.model}`);
            log("");
            log("Next steps:");
            log("1. Set your OpenAI API key: export OPENAI_API_KEY='sk-your-key'");
            log("2. Add your first translation: translations key add WELCOME 'Welcome!' 'Main greeting'");
            log("3. Add more languages: translations lang add fr es de");
        } catch (error) {
            console.error("❌ Failed to initialize configuration:", error);
            process.exit(1);
        }
    },
});

// Version command
const versionCmd = command({
    name: "version",
    description: "Show version information",
    args: {},
    handler: async () => {
        console.log(`${name} v${version}`);
    },
});

const rootCmd = subcommands({
    name: "translations",
    description: "AI-powered translation management tool",
    cmds: {
        init: initCmd,
        key: keyCmd,
        lang: langCmd,
        version: versionCmd,
    },
});

async function main(): Promise<void> {
    await run(rootCmd, process.argv.slice(2));
}

main().catch(error => {
    console.error("❌ Unexpected error:", error);
    process.exit(1);
});
