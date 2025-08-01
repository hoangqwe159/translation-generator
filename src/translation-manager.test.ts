import { describe, it, expect, beforeEach, afterEach, vi, MockedFunction } from "vitest";
import yaml from "yaml";
import { addTranslationKey, addLanguage, deleteTranslationKey } from "./translation-manager";
import { TranslationConfig } from "./config/config";
import * as translateModule from "./ai/translate";
import * as fsExtra from "fs-extra";

// Mock fs-extra
vi.mock("fs-extra", () => ({
    readFile: vi.fn(),
    writeFile: vi.fn(),
    pathExists: vi.fn(),
    readdir: vi.fn(),
}));

// Mock the AI translation module
vi.mock("./ai/translate", () => ({
    translateSingleKey: vi.fn(),
    translateMultipleKeys: vi.fn(),
}));

// Mock config functions
vi.mock("./config/config", async importOriginal => {
    const actual = (await importOriginal()) as any;
    return {
        ...actual,
        ensureTranslationDir: vi.fn().mockResolvedValue(undefined),
    };
});

describe("translation-manager", () => {
    const mockConfig: TranslationConfig = {
        translationDir: "/test/translations",
        model: "gpt-4o",
    };

    const mockTranslateSingleKey = translateModule.translateSingleKey as MockedFunction<
        typeof translateModule.translateSingleKey
    >;
    const mockTranslateMultipleKeys = translateModule.translateMultipleKeys as MockedFunction<
        typeof translateModule.translateMultipleKeys
    >;
    const mockPathExists = vi.mocked(fsExtra.pathExists);
    const mockReadFile = vi.mocked(fsExtra.readFile);
    const mockWriteFile = vi.mocked(fsExtra.writeFile);
    const mockReaddir = vi.mocked(fsExtra.readdir);

    beforeEach(() => {
        // Clear all mocks
        vi.clearAllMocks();

        // Setup default mock responses

        mockPathExists.mockResolvedValue(true as any);
        mockWriteFile.mockResolvedValue();

        // Setup default file system responses
        mockReadFile.mockImplementation((filePath: any) => {
            const path = filePath.toString();
            if (path.includes("translations.yaml")) {
                return Promise.resolve(
                    yaml.stringify({
                        "welcome.message": "Welcome message shown to users",
                        "login.button": "Button text for login action",
                    }),
                );
            } else if (path.includes("en.yaml")) {
                return Promise.resolve(
                    yaml.stringify({
                        "welcome.message": "Welcome to our application!",
                        "login.button": "Log In",
                    }),
                );
            } else if (path.includes("es.yaml")) {
                return Promise.resolve(
                    yaml.stringify({
                        "welcome.message": "¡Bienvenido a nuestra aplicación!",
                        "login.button": "Iniciar Sesión",
                    }),
                );
            } else if (path.includes("fr.yaml")) {
                return Promise.resolve(
                    yaml.stringify({
                        "welcome.message": "Bienvenue dans notre application!",
                        "login.button": "Se Connecter",
                    }),
                );
            }
            return Promise.resolve("{}");
        }) as any;

        mockReaddir.mockResolvedValue(["en.yaml", "es.yaml", "fr.yaml", "translations.yaml"] as any);
    });

    afterEach(() => {
        vi.clearAllMocks();
    });

    describe("addTranslationKey", () => {
        it("should add a new translation key and translate it to all existing languages", async () => {
            // Setup mock AI response
            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "Sign Up", source: "ai" },
                es: { value: "Registrarse", source: "ai" },
                fr: { value: "S'inscrire", source: "ai" },
            });

            const verbosityOptions = { verbose: true, quiet: false };

            await addTranslationKey(
                "signup.button",
                "Sign Up",
                "Button text for user registration",
                mockConfig,
                verbosityOptions,
            );

            // Verify AI translation was called with correct parameters
            expect(mockTranslateSingleKey).toHaveBeenCalledWith(
                ["en", "es", "fr"],
                "signup.button",
                "Sign Up",
                "Button text for user registration",
                "gpt-4o",
            );

            // Verify translations.yaml was written
            expect(mockWriteFile).toHaveBeenCalledWith(
                expect.stringContaining("translations.yaml"),
                expect.stringContaining("signup.button"),
                "utf8",
            );

            // Verify language files were written
            expect(mockWriteFile).toHaveBeenCalledWith(expect.stringContaining("en.yaml"), expect.any(String), "utf8");
            expect(mockWriteFile).toHaveBeenCalledWith(expect.stringContaining("es.yaml"), expect.any(String), "utf8");
            expect(mockWriteFile).toHaveBeenCalledWith(expect.stringContaining("fr.yaml"), expect.any(String), "utf8");
        });

        it("should work with quiet mode (no verbose output)", async () => {
            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "Reset Password", source: "ai" },
                es: { value: "Restablecer Contraseña", source: "ai" },
                fr: { value: "Réinitialiser le Mot de Passe", source: "ai" },
            });

            const verbosityOptions = { verbose: false, quiet: true };

            await addTranslationKey(
                "reset.password",
                "Reset Password",
                "Link text for password reset",
                mockConfig,
                verbosityOptions,
            );

            // Verify the function completed successfully
            expect(mockTranslateSingleKey).toHaveBeenCalled();
        });

        it("should handle empty language directory (no existing language files)", async () => {
            // Setup empty translations directory
            mockReaddir.mockResolvedValue(["translations.yaml"] as any);
            mockTranslateSingleKey.mockResolvedValue({});

            const verbosityOptions = { verbose: true };

            await addTranslationKey("new.key", "New Key", "A new translation key", mockConfig, verbosityOptions);

            // Verify AI translation was called with empty language array
            expect(mockTranslateSingleKey).toHaveBeenCalledWith(
                [],
                "new.key",
                "New Key",
                "A new translation key",
                "gpt-4o",
            );
        });
    });

    describe("addLanguage", () => {
        it("should create a new language file with translated content", async () => {
            // Mock pathExists to return false for new language (German)
            mockPathExists.mockImplementation((filePath: string) => {
                if (filePath.includes("de.yaml")) {
                    return Promise.resolve(false);
                }
                return Promise.resolve(true);
            });

            mockTranslateMultipleKeys.mockResolvedValue({
                "welcome.message": { value: "Willkommen in unserer Anwendung!", source: "ai" },
                "login.button": { value: "Anmelden", source: "ai" },
            });

            const verbosityOptions = { verbose: true };

            await addLanguage("de", mockConfig, verbosityOptions);

            // Verify AI translation was called with correct parameters
            expect(mockTranslateMultipleKeys).toHaveBeenCalledWith(
                "de",
                {
                    "welcome.message": "Welcome to our application!",
                    "login.button": "Log In",
                },
                {
                    "welcome.message": "Welcome message shown to users",
                    "login.button": "Button text for login action",
                },
                "gpt-4o",
            );

            // Verify German language file was written
            expect(mockWriteFile).toHaveBeenCalledWith(expect.stringContaining("de.yaml"), expect.any(String), "utf8");
        });

        it("should not overwrite existing language file", async () => {
            const verbosityOptions = { verbose: false };

            await addLanguage("es", mockConfig, verbosityOptions);

            // Verify AI translation was not called
            expect(mockTranslateMultipleKeys).not.toHaveBeenCalled();
        });

        it("should handle missing translations.yaml file", async () => {
            // Mock pathExists to return false for translations.yaml
            mockPathExists.mockImplementation((filePath: string) => {
                if (filePath.includes("translations.yaml")) {
                    return Promise.resolve(false);
                }
                return Promise.resolve(true);
            });

            const verbosityOptions = { verbose: true };

            await addLanguage("de", mockConfig, verbosityOptions);

            // Verify AI translation was not called
            expect(mockTranslateMultipleKeys).not.toHaveBeenCalled();
        });
    });

    describe("deleteTranslationKey", () => {
        it("should delete translation key from all files", async () => {
            const verbosityOptions = { verbose: true };

            await deleteTranslationKey("login.button", mockConfig, verbosityOptions);

            // Verify files were written (indicating deletion occurred)
            expect(mockWriteFile).toHaveBeenCalledWith(
                expect.stringContaining("translations.yaml"),
                expect.any(String),
                "utf8",
            );
        });

        it("should handle non-existent translation key", async () => {
            // Mock readFile to return content without the key
            mockReadFile.mockImplementation((filePath: any) => {
                const path = filePath.toString();
                if (path.includes("translations.yaml")) {
                    return Promise.resolve(
                        yaml.stringify({
                            "welcome.message": "Welcome message shown to users",
                            // No 'nonexistent.key'
                        }),
                    );
                }
                return Promise.resolve("{}");
            }) as any;

            const verbosityOptions = { verbose: false };

            await deleteTranslationKey("nonexistent.key", mockConfig, verbosityOptions);

            // Verify translations.yaml was not modified (only one write call for reading)
            const translationsWrites = mockWriteFile.mock.calls.filter(call =>
                call[0].toString().includes("translations.yaml"),
            );
            expect(translationsWrites).toHaveLength(0);
        });

        it("should handle missing translations.yaml file", async () => {
            mockPathExists.mockImplementation((filePath: string) => {
                if (filePath.includes("translations.yaml")) {
                    return Promise.resolve(false);
                }
                return Promise.resolve(true);
            });

            const verbosityOptions = { verbose: true };

            await deleteTranslationKey("login.button", mockConfig, verbosityOptions);

            // Should not throw error and should not try to write files
            expect(mockWriteFile).not.toHaveBeenCalled();
        });
    });

    describe("verbosity options", () => {
        it("should respect quiet flag by not logging", async () => {
            const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "Test", source: "ai" },
                es: { value: "Prueba", source: "ai" },
            });

            await addTranslationKey("test.key", "Test", "Test description", mockConfig, { quiet: true });

            expect(consoleSpy).not.toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        it("should show verbose output when verbose flag is true", async () => {
            const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "Test", source: "ai" },
                es: { value: "Prueba", source: "ai" },
            });

            await addTranslationKey("test.key", "Test", "Test description", mockConfig, { verbose: true });

            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining("🔍"));
            consoleSpy.mockRestore();
        });

        it("should not log when verbosity options are not provided (default behavior)", async () => {
            const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "Test", source: "ai" },
                es: { value: "Prueba", source: "ai" },
            });

            await addTranslationKey("test.key", "Test", "Test description", mockConfig);

            // Should not show verbose output (no verbose flag set)
            expect(consoleSpy).not.toHaveBeenCalledWith(expect.stringContaining("🔍"));
            consoleSpy.mockRestore();
        });
    });

    describe("file operations", () => {
        it("should handle YAML parsing errors gracefully", async () => {
            // Mock readFile to return invalid YAML
            mockReadFile.mockImplementation(() => {
                return Promise.resolve("invalid: yaml: content: [");
            }) as any;

            const verbosityOptions = { verbose: true };

            await expect(
                addTranslationKey("test.key", "Test", "Test description", mockConfig, verbosityOptions),
            ).rejects.toThrow();
        });

        it("should preserve existing file formatting when possible", async () => {
            mockTranslateSingleKey.mockResolvedValue({
                en: { value: "New Value", source: "ai" },
            });

            await addTranslationKey("new.key", "New Value", "New description", mockConfig);

            // Check that files were written
            expect(mockWriteFile).toHaveBeenCalled();
        });
    });

    describe("error handling", () => {
        it("should handle file system errors gracefully", async () => {
            // Mock fs operations to throw errors
            mockPathExists.mockRejectedValue(new Error("File system error"));

            await expect(addTranslationKey("test.key", "Test", "Test description", mockConfig)).rejects.toThrow(
                "File system error",
            );
        });

        it("should handle AI translation errors", async () => {
            mockTranslateSingleKey.mockRejectedValue(new Error("AI service unavailable"));

            await expect(addTranslationKey("test.key", "Test", "Test description", mockConfig)).rejects.toThrow(
                "AI service unavailable",
            );
        });
    });
});
