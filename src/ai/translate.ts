import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { JsonOutputFunctionsParser } from "langchain/output_parsers";

/**
 * Create ChatOpenAI model instance with specified model name
 * @param modelName Model name (e.g., "gpt-4o", "gpt-3.5-turbo")
 * @returns ChatOpenAI instance
 */
function createModel(modelName: string = "gpt-4o"): ChatOpenAI {
    return new ChatOpenAI({
        temperature: 0,
        topP: 1,
        modelName,
    });
}

// Define the function schema for structured translation output
const translationFunction = {
    name: "provide_translations",
    description: "Provide translations for a given key in multiple languages",
    parameters: {
        type: "object",
        properties: {
            "^[A-Za-z]{2}$": {
                type: "object",
                properties: {
                    value: {
                        type: "string",
                        description: "The translated text",
                    },
                    source: {
                        type: "string",
                        enum: ["human", "ai"],
                        description: "Source of the translation: 'human' if provided by user, 'ai' if generated",
                    },
                },
                required: ["value", "source"],
            },
        },
        additionalProperties: true,
    },
};

export async function translateSingleKey(
    targetLangs: string[],
    key: string,
    englishTranslation?: string,
    description?: string,
    modelName: string = "gpt-4o",
): Promise<Record<string, { value: string; source: string }>> {
    const systemPrompt = `You are a professional translator specializing in software localization. Your task is to translate UI text for a business application called TasHelix.

IMPORTANT GUIDELINES:
1. Maintain consistency with software terminology
2. Keep UI text concise and user-friendly
3. Preserve any placeholders ({{variable}}, %s, etc.) exactly as they appear
4. Use formal tone appropriate for business software
5. Consider context of enterprise document management system
6. Return ONLY valid JSON, no additional text or formatting

CONTEXT: TasHelix is an enterprise document management and workflow system used by businesses for:
- Document scanning and OCR
- Workflow automation
- User management
- Data entry and validation
- Reporting and analytics
`;

    const userPrompt = `Translate the following for a business application interface:

Translation Key: "${key}"
${englishTranslation ? `English Text: "${englishTranslation}"` : ""}
${description ? `Context/Description: "${description}"` : ""}

${!englishTranslation ? `NOTE: Since no English translation is provided, infer the meaning from the key name "${key}" and create appropriate translations.` : ""}

Target Languages: ${targetLangs.join(", ")}

INSTRUCTIONS:
- Always include English (en) in your response
- If English translation is provided above, use it with source "human"
- If English translation is NOT provided, infer it from the key and use source "ai"  
- For all other languages, always use source "ai"
- Maintain consistency with software terminology
- Keep UI text concise and user-friendly
- Preserve any placeholders ({{variable}}, %s, etc.) exactly as they appear
- Use formal tone appropriate for business software

Please provide translations using the function call.`;

    try {
        const messages = [new SystemMessage(systemPrompt), new HumanMessage(userPrompt)];

        // Create model instance with specified model name
        const model = createModel(modelName);

        // Create the chain: model -> function binding -> parser
        const modelWithFunctions = model.withConfig({
            functions: [translationFunction],
            function_call: { name: "provide_translations" },
        });

        const parser = new JsonOutputFunctionsParser();
        const chain = modelWithFunctions.pipe(parser);

        // Invoke the chain
        const response = await chain.invoke(messages);
        const translations = response as Record<string, { value: string; source: string }>;

        // Calculate token usage and estimated cost
        const inputText = systemPrompt + userPrompt;
        const outputText = JSON.stringify(translations);

        // Rough token estimation (1 token ≈ 4 characters for GPT-4)
        const inputTokens = Math.ceil(inputText.length / 4);
        const outputTokens = Math.ceil(outputText.length / 4);

        // GPT-4o pricing (as of 2024): $5.00 per 1M input tokens, $20.00 per 1M output tokens
        const inputCost = (inputTokens / 1_000_000) * 5.0;
        const outputCost = (outputTokens / 1_000_000) * 20.0;
        const totalCost = inputCost + outputCost;

        console.log(`📊 Token Usage:`);
        console.log(`   Input tokens: ${inputTokens}`);
        console.log(`   Output tokens: ${outputTokens}`);
        console.log(`   Total tokens: ${inputTokens + outputTokens}`);
        console.log(`💰 Estimated Cost:`);
        console.log(`   Input cost: $${inputCost.toFixed(6)}`);
        console.log(`   Output cost: $${outputCost.toFixed(6)}`);
        console.log(`   Total cost: $${totalCost.toFixed(6)}`);

        console.log(`✅ Translations for key "${key}" generated successfully via function calling chain.`);
        console.log(translations);
        // Validate that all requested languages are present
        const result: Record<string, { value: string; source: string }> = {};

        // Always include English in the result
        if (translations["en"] && translations["en"].value) {
            result["en"] = {
                value: translations["en"].value,
                source: translations["en"].source || (englishTranslation ? "human" : "ai"),
            };
        } else {
            // Fallback for English
            result["en"] = {
                value: englishTranslation || key,
                source: englishTranslation ? "human" : "fallback",
            };
        }

        // Process target languages
        for (const lang of targetLangs) {
            if (lang === "en") continue; // Already handled above

            if (translations[lang] && translations[lang].value) {
                result[lang] = {
                    value: translations[lang].value,
                    source: "ai",
                };
            } else {
                console.warn(`Translation missing for language: ${lang}`);
                result[lang] = {
                    value: englishTranslation || key,
                    source: "fallback",
                };
            }
        }

        return result;
    } catch (error) {
        console.error(`Translation failed for key "${key}":`, error);

        // Fallback: return original English text or key for all languages
        const fallbackResult: Record<string, { value: string; source: string }> = {};

        // Always include English
        fallbackResult["en"] = {
            value: englishTranslation || key,
            source: englishTranslation ? "human" : "fallback",
        };

        // Add target languages
        for (const lang of targetLangs) {
            if (lang === "en") continue; // Already handled above
            fallbackResult[lang] = {
                value: englishTranslation || key,
                source: "fallback",
            };
        }

        return fallbackResult;
    }
}

// Define the function schema for structured translation output
// Record<string, { value: string; source: string }>
const translateMultipleKeysFunction = {
    name: "provide_translation",
    description: "Provide translation for given keys in a language",
    parameters: {
        type: "object",
        properties: {
            "^[A-Za-z][A-Za-z0-9_-.]*$": {
                type: "object",
                properties: {
                    value: {
                        type: "string",
                        description: "The translated text",
                    },
                    source: {
                        type: "string",
                        enum: ["human", "ai"],
                        description: "Source of the translation: 'human' if provided by user, 'ai' if generated",
                    },
                },
                required: ["value", "source"],
            },
        },
        additionalProperties: true,
    },
};

export async function translateMultipleKeys(
    targetLang: string,
    englishTranslations: Record<string, { value: string; source: string }>,
    descriptions: Record<string, string> = {},
    modelName: string = "gpt-4o",
): Promise<Record<string, { value: string; source: string }>> {
    const keys = Object.keys(englishTranslations);
    const CHUNK_SIZE = 100;

    // If keys are 100 or fewer, process normally
    if (keys.length <= CHUNK_SIZE) {
        return translateChunk(targetLang, englishTranslations, descriptions, modelName);
    }

    // For larger batches, chunk and process in parallel
    console.log(`🔄 Processing ${keys.length} keys in chunks of ${CHUNK_SIZE} using Promise.all...`);

    const chunks = chunkArray(keys, CHUNK_SIZE);

    // Create chunk processing tasks
    const chunkTasks = chunks.map((chunk, index) => ({
        chunk,
        index,
        process: async () => {
            const chunkTranslations: Record<string, { value: string; source: string }> = {};
            const chunkDescriptions: Record<string, string> = {};

            // Prepare chunk data
            chunk.forEach(key => {
                chunkTranslations[key] = englishTranslations[key];
                if (descriptions[key]) {
                    chunkDescriptions[key] = descriptions[key];
                }
            });

            console.log(`📦 Processing chunk ${index + 1}/${chunks.length} (${chunk.length} keys)...`);

            try {
                const result = await translateChunk(targetLang, chunkTranslations, chunkDescriptions, modelName);
                console.log(`✅ Chunk ${index + 1} completed successfully`);
                return result;
            } catch (error) {
                console.error(`❌ Chunk ${index + 1} failed:`, error);

                // If chunk is small enough, try individual key translation as last resort
                if (chunk.length <= 5) {
                    console.log(`🔄 Attempting individual key translation for chunk ${index + 1}...`);

                    const individualResults: Record<string, { value: string; source: string }> = {};

                    for (const key of chunk) {
                        try {
                            const singleResult = await translateSingleKey(
                                [targetLang],
                                key,
                                englishTranslations[key].value,
                                descriptions[key],
                                modelName,
                            );
                            if (singleResult[targetLang]) {
                                individualResults[key] = singleResult[targetLang];
                            } else {
                                individualResults[key] = {
                                    value: englishTranslations[key].value,
                                    source: "fallback",
                                };
                            }
                        } catch (singleError) {
                            console.warn(`Failed to translate individual key ${key}:`, singleError);
                            individualResults[key] = {
                                value: englishTranslations[key].value,
                                source: "fallback",
                            };
                        }
                    }

                    console.log(`✅ Individual translation completed for chunk ${index + 1}`);
                    return individualResults;
                }

                // Return fallback translations for this chunk
                const fallbackResult: Record<string, { value: string; source: string }> = {};
                chunk.forEach(key => {
                    fallbackResult[key] = {
                        value: englishTranslations[key].value,
                        source: "fallback",
                    };
                });
                return fallbackResult;
            }
        },
    }));

    try {
        console.log(`🚀 Starting ${chunks.length} chunks with Promise Pool (5 workers)...`);

        // Execute chunks using Promise Pool with 5 concurrent workers
        const { results: chunkResults } = await promisePool(chunkTasks, 5);

        // Merge all results
        const finalResult: Record<string, { value: string; source: string }> = {};
        chunkResults.forEach(chunkResult => {
            Object.assign(finalResult, chunkResult);
        });

        console.log(`\n📊 Promise Pool Translation Summary:`);
        console.log(`   Total keys processed: ${keys.length}`);
        console.log(`   Total chunks: ${chunks.length}`);
        console.log(`   Processed with: 5 concurrent workers`);
        console.log(`✅ All chunks completed successfully!`);

        return finalResult;
    } catch (error) {
        console.error(`Parallel translation failed:`, error);

        // This shouldn't happen since we handle errors in individual chunks
        // But provide fallback just in case
        const fallbackResult: Record<string, { value: string; source: string }> = {};
        keys.forEach(key => {
            fallbackResult[key] = {
                value: englishTranslations[key].value,
                source: "fallback",
            };
        });

        return fallbackResult;
    }
}

// Helper function to chunk array
function chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += size) {
        chunks.push(array.slice(i, i + size));
    }
    return chunks;
}

// Custom Promise Pool implementation
async function promisePool<T>(
    tasks: Array<{ process: () => Promise<T> }>,
    concurrency: number,
): Promise<{ results: T[] }> {
    const results: T[] = new Array(tasks.length);
    let index = 0;

    // Worker function that processes tasks
    const worker = async (): Promise<void> => {
        while (index < tasks.length) {
            const currentIndex = index++;
            const task = tasks[currentIndex];

            try {
                results[currentIndex] = await task.process();
            } catch (error) {
                // Error handling is done within the task.process() method
                // This catch is just a safety net
                throw error;
            }
        }
    };

    // Create worker promises up to the concurrency limit
    const workers: Promise<void>[] = [];
    for (let i = 0; i < Math.min(concurrency, tasks.length); i++) {
        workers.push(worker());
    }

    // Wait for all workers to complete
    await Promise.all(workers);

    return { results };
}

// Core translation function for a single chunk
async function translateChunk(
    targetLang: string,
    englishTranslations: Record<string, { value: string; source: string }>,
    descriptions: Record<string, string> = {},
    modelName: string = "gpt-4o",
): Promise<Record<string, { value: string; source: string }>> {
    const keys = Object.keys(englishTranslations);

    const systemPrompt = `You are a professional translator specializing in software localization for TasHelix enterprise software.

GUIDELINES:
1. Maintain consistency with software terminology
2. Keep UI text concise and professional
3. Preserve placeholders exactly ({{variable}}, %s, etc.)
4. Use formal business language
5. Consider enterprise context
6. When no description is provided, infer the UI context from the English text and key name

TasHelix handles: document scanning, OCR, workflows, user management, data validation, reporting.

COMMON UI PATTERNS TO RECOGNIZE:
- Buttons: "Save", "Delete", "Cancel", "Submit" → Action buttons
- Labels: "Name", "Email", "Status" → Form field labels  
- Messages: "Success", "Error", "Warning" → Status messages
- Navigation: "Home", "Settings", "Profile" → Menu items
- Actions: "Upload", "Download", "Export" → User actions`;

    // Build user prompt with all keys
    const userPrompt = `Translate the following ${keys.length} keys to ${targetLang}:

${keys
    .map(key => {
        const englishText = englishTranslations[key].value;
        const desc = descriptions[key] ? ` (Context: ${descriptions[key]})` : "";
        return `${key}: "${englishText}"${desc}`;
    })
    .join("\n")}

Instructions:
- Translate each key to ${targetLang}
- Use source "ai" for all translations
- For keys without explicit context, infer the UI purpose from the English text and key name
- Maintain consistency across all keys
- Keep professional business tone
- Consider how the text would appear in a business software interface

Examples of context inference:
- "SAVE_BUTTON" with text "Save" → Button for saving data
- "USER_NAME_LABEL" with text "User Name" → Form field label
- "ERROR_MESSAGE" with text "Invalid input" → Error notification
- "MENU_SETTINGS" with text "Settings" → Navigation menu item

Expected output format:
{
  "KEY_1": {"value": "Translated text", "source": "ai"},
  "KEY_2": {"value": "Translated text", "source": "ai"}
}

Provide translations using the function call.`;

    const messages = [new SystemMessage(systemPrompt), new HumanMessage(userPrompt)];

    // Create model instance with specified model name
    const model = createModel(modelName);

    // Create the chain with function calling
    const modelWithFunctions = model.withConfig({
        functions: [translateMultipleKeysFunction],
        function_call: { name: "provide_translation" },
    });

    const parser = new JsonOutputFunctionsParser();
    const chain = modelWithFunctions.pipe(parser);

    // Invoke the chain
    const response = await chain.invoke(messages);

    const batchTranslations = response as Record<string, { value: string; source: string }>;

    // Validate response is not empty
    if (!batchTranslations || typeof batchTranslations !== "object" || Object.keys(batchTranslations).length === 0) {
        console.log(`⚠️ AI returned empty response for ${keys.length} keys. Retrying once...`);

        // Retry once with a simplified prompt
        const retryUserPrompt = `URGENT: Translate these ${keys.length} keys to ${targetLang}. The previous response was empty.

${keys.map(key => `${key}: "${englishTranslations[key].value}"`).join("\n")}

Return JSON format: {"KEY_NAME": {"value": "translation", "source": "ai"}}
Use the function call to provide translations.`;

        const retryMessages = [new SystemMessage(systemPrompt), new HumanMessage(retryUserPrompt)];
        const retryResponse = await chain.invoke(retryMessages);
        const retryTranslations = retryResponse as Record<string, { value: string; source: string }>;

        if (
            !retryTranslations ||
            typeof retryTranslations !== "object" ||
            Object.keys(retryTranslations).length === 0
        ) {
            console.error(`❌ Retry also failed. Using fallback for all ${keys.length} keys.`);
            throw new Error(`AI returned empty response twice for chunk with ${keys.length} keys`);
        }

        console.log(`✅ Retry successful, got ${Object.keys(retryTranslations).length} translations`);
        Object.assign(batchTranslations, retryTranslations);
    }

    // Log response validation
    const receivedKeys = Object.keys(batchTranslations);
    const missingKeys = keys.filter(key => !batchTranslations[key] || !batchTranslations[key].value);

    if (missingKeys.length > 0) {
        console.log(`⚠️ Missing translations for ${missingKeys.length}/${keys.length} keys:`, missingKeys.slice(0, 5));
    } else {
        console.log(`✅ Received all ${keys.length} translations successfully`);
    }

    // Calculate token usage and estimated cost
    const inputText = systemPrompt + userPrompt;
    const outputText = JSON.stringify(batchTranslations);

    const inputTokens = Math.ceil(inputText.length / 4);
    const outputTokens = Math.ceil(outputText.length / 4);
    const totalCost = (inputTokens / 1_000_000) * 5.0 + (outputTokens / 1_000_000) * 20.0;

    console.log(
        `📊 Chunk tokens: ${inputTokens + outputTokens} | Cost: $${totalCost.toFixed(6)} | Keys: ${keys.length}/${Object.keys(batchTranslations).length}`,
    );

    // Validate and process results
    const result: Record<string, { value: string; source: string }> = {};
    let successCount = 0;
    let fallbackCount = 0;

    for (const key of keys) {
        if (batchTranslations[key] && batchTranslations[key].value && batchTranslations[key].value.trim() !== "") {
            result[key] = {
                value: batchTranslations[key].value,
                source: "ai",
            };
            successCount++;
        } else {
            console.warn(`Translation missing or empty for key: ${key}`);
            result[key] = {
                value: englishTranslations[key].value,
                source: "fallback",
            };
            fallbackCount++;
        }
    }

    if (fallbackCount > 0) {
        console.warn(`⚠️ Used fallback for ${fallbackCount}/${keys.length} keys in this chunk`);
    }

    return result;
}
