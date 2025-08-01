import fs from "fs";
import path from "path";
import yaml from "js-yaml";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";

export const traverse = (_traverse as any).default as typeof _traverse;
import * as t from "@babel/types";

import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LANG_DIR = path.resolve(__dirname, "../packages/localization/src/langs");
const OUTPUT_DIR = path.resolve(__dirname, "../packages/tashelix-translations/src/translations");

function extractTranslations(filePath: string): Record<string, string> {
    const code = fs.readFileSync(filePath, "utf8");
    const ast = parse(code, { sourceType: "module", plugins: ["typescript"] });
    const translations: Record<string, string> = {};

    traverse(ast, {
        ObjectProperty(propertyPath) {
            if (
                t.isIdentifier(propertyPath.node.key, { name: "translations" }) &&
                t.isObjectExpression(propertyPath.node.value)
            ) {
                for (const prop of propertyPath.node.value.properties) {
                    if (
                        t.isObjectProperty(prop) &&
                        t.isIdentifier(prop.key) &&
                        (t.isStringLiteral(prop.value) || t.isTemplateLiteral(prop.value))
                    ) {
                        const key = prop.key.name;
                        const value =
                            t.isStringLiteral(prop.value) ?
                                prop.value.value
                            :   prop.value.quasis.map(q => q.value.cooked).join("{{...}}");
                        translations[key] = value;
                    }
                }
            }
        },
    });

    return translations;
}

function writeYamlFile(filePath: string, data: any): void {
    const yamlStr = yaml.dump(data, { lineWidth: 1000 });
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, yamlStr, "utf8");
}

function main(): void {
    const files = fs.readdirSync(LANG_DIR).filter(f => f.endsWith(".ts") && f !== "en_alt.ts");
    const allKeys = new Set<string>();
    const langData: Record<string, Record<string, any>> = {};

    console.log(`Processing ${files.length} language files...`);

    // First, process English as the base language
    const enFile = "en.ts";
    if (!files.includes(enFile)) {
        console.error("Error: en.ts not found! English is required as the base language.");
        return;
    }

    console.log("Processing base language (English)...");
    const enPath = path.join(LANG_DIR, enFile);
    const enTranslations = extractTranslations(enPath);
    langData["en"] = {};

    for (const [key, value] of Object.entries(enTranslations)) {
        allKeys.add(key);
        langData["en"][key] = { value, source: "human" };
    }
    console.log(`  - Found ${Object.keys(enTranslations).length} keys for en (base language)`);

    // Process other languages and detect missing keys
    console.log("\nProcessing other languages...");
    for (const file of files) {
        if (file === enFile) continue; // Skip English as we already processed it

        const lang = file.replace(".ts", "");
        const fullPath = path.join(LANG_DIR, file);
        console.log(`Processing language file: ${file}`);
        const translations = extractTranslations(fullPath);
        langData[lang] = {};

        for (const [key, value] of Object.entries(translations)) {
            langData[lang][key] = { value, source: "human" };
        }

        const missingKeys = Array.from(allKeys).filter(key => !translations[key]);
        console.log(`  - Found ${Object.keys(translations).length} keys for ${lang}`);
        if (missingKeys.length > 0) {
            console.log(
                `  - Missing ${missingKeys.length} keys: ${missingKeys.slice(0, 5).join(", ")}${missingKeys.length > 5 ? "..." : ""}`,
            );
        } else {
            console.log(`  - No missing keys for ${lang}!`);
        }
    }

    console.log(`\nBase language (en) has ${allKeys.size} keys`);

    const translationYaml: Record<string, string> = {};
    for (const key of Array.from(allKeys).sort()) {
        translationYaml[key] = "";
    }

    console.log("Writing translations.yaml...");
    writeYamlFile(path.join(OUTPUT_DIR, "translations.yaml"), translationYaml);

    for (const [lang, entries] of Object.entries(langData)) {
        const langYaml: Record<string, any> = {};
        for (const key of Object.keys(translationYaml)) {
            if (entries[key]) {
                langYaml[key] = entries[key];
            } else {
                langYaml[key] = { value: "", source: "ai" };
            }
        }
        console.log(`Writing ${lang}.yaml...`);
        writeYamlFile(path.join(OUTPUT_DIR, `${lang}.yaml`), langYaml);
        console.log("Migration complete.");
    }
}

main();
