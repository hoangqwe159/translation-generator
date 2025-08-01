# Unit Tests for Translation Manager

This file contains comprehensive unit tests for the `translation-manager.ts` module.

## Test Coverage

### Core Functions

- **addTranslationKey**: Testing translation key addition, AI integration, and file updates
- **addLanguage**: Testing new language creation and AI translation
- **deleteTranslationKey**: Testing key deletion across all language files

### Features Tested

- **Verbosity Options**: Testing `--verbose` and `--quiet` flags
- **File Operations**: YAML parsing, file reading/writing, error handling
- **AI Integration**: Mocked AI translation services
- **Error Handling**: File system errors, missing files, invalid YAML

### Mock Strategy

- **fs-extra**: File system operations are mocked using Vitest
- **AI Translation**: Translation services are mocked to avoid API calls
- **Console Output**: Logging behavior is tested with console spies

## Running Tests

```bash
# Run all tests once
bun run test

# Run tests in watch mode
bun run test:watch

# Run tests with UI
bun run test:ui

# Run tests with coverage
bun run test:coverage
```

## Test Organization

Tests are organized by function and feature:

1. Core functionality tests for each exported function
2. Verbosity and logging behavior tests
3. File operation and error handling tests
4. Edge cases and error conditions

All tests use mocked dependencies to ensure fast, reliable, and isolated testing.
