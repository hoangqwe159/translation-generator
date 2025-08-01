# TasHelix Translation Generator - Phase 1 Implementation

## Overview

The TasHelix Translations package has been enhanced to support configurable translation directories and AI models. You can now use it with any project structure and customize the AI model used for translations.

## New Features

### 1. Configuration System

- **JSON Configuration**: Uses `translation.config.json` for persistent settings
- **CLI Overrides**: Command-line options override config file settings
- **Auto-save**: CLI options are automatically saved to config file

### 2. Flexible Directory Support

- **Custom Paths**: Specify any directory for translations (relative or absolute)
- **Auto-creation**: Translation directories are created automatically if they don't exist
- **Path Resolution**: Smart handling of relative and absolute paths

### 3. Configurable AI Models

- **Model Selection**: Choose between different OpenAI models (gpt-4o, gpt-3.5-turbo, etc.)
- **Per-operation**: Override model for specific operations
- **Cost Optimization**: Use different models based on your needs

## Configuration File

### Default Location

```
./translation.config.json
```

### Example Configuration

```json
{
    "translationDir": "./src/translations",
    "model": "gpt-4o"
}
```

### Configuration Options

- `translationDir`: Path to translation directory (relative or absolute)
- `model`: AI model to use for translations

## CLI Usage

### Global Options

All commands now support these **optional** global options:

- `--dir <path>`: Specify translation directory (optional)
- `--model <model>`: Specify AI model (optional)

When options are not provided, the system will:

1. Load settings from `translation.config.json` if it exists
2. Use default values if no config file is found

### Commands

#### Add Translation Key

```bash
# Use config file settings (no options needed)
translations key add WELCOME "Welcome" "Greeting message"

# Override directory and model (optional)
translations --dir ./i18n --model gpt-3.5-turbo key add GOODBYE "Goodbye" "Farewell message"

# Use custom directory only (saves to config)
translations --dir /absolute/path/to/translations key add TEST "Test" "Test message"

# Override model only
translations --model gpt-4o key add BUTTON "Click me" "Button text"
```

#### Add Language

```bash
# Use config file settings (no options needed)
translations lang add fr

# Override model for this operation (optional)
translations --model gpt-4o lang add de

# Use custom directory (optional)
translations --dir ./locales lang add es
```

#### Delete Translation Key

```bash
# Use config file settings (no options needed)
translations key delete WELCOME

# Use custom directory (optional)
translations --dir ./custom/translations key delete OLD_KEY
```

## Migration from Previous Version

### Backward Compatibility

The updated package maintains full backward compatibility:

- Commands without options work exactly as before
- Default directory is `./src/translations`
- Default model is `gpt-4o`

### Upgrading

1. **No changes required**: Existing usage continues to work
2. **Optional enhancement**: Add `--dir` and `--model` options as needed
3. **Configuration file**: Automatically created when options are used

## Examples

### First Time Setup in New Project

```bash
# Initialize translations in custom directory
translations --dir ./i18n --model gpt-4o key add WELCOME "Welcome" "Main greeting"

# This creates translation.config.json:
# {
#   "translationDir": "./i18n",
#   "model": "gpt-4o"
# }
```

### Working with Multiple Projects

```bash
# Project A (React app)
cd /path/to/project-a
translations --dir ./src/locales key add BUTTON_SAVE "Save" "Save button"

# Project B (Vue app)
cd /path/to/project-b
translations --dir ./lang --model gpt-3.5-turbo key add MENU_HOME "Home" "Home menu item"
```

### Directory Structure Examples

#### Traditional Structure

```
project/
├── src/
│   └── translations/
│       ├── translations.yaml
│       ├── en.yaml
│       └── fr.yaml
└── translation.config.json
```

#### Custom Structure

```
project/
├── i18n/
│   ├── translations.yaml
│   ├── en.yaml
│   └── es.yaml
└── translation.config.json  # { "translationDir": "./i18n" }
```

#### Multiple Project Setup

```
workspace/
├── project-a/
│   ├── locales/
│   │   ├── translations.yaml
│   │   └── en.yaml
│   └── translation.config.json  # { "translationDir": "./locales" }
└── project-b/
    ├── lang/
    │   ├── translations.yaml
    │   └── en.yaml
    └── translation.config.json  # { "translationDir": "./lang" }
```

## Technical Details

### Configuration Management

- **Loading**: Config loaded from `translation.config.json` in current directory
- **Merging**: CLI options override config file values
- **Saving**: Updated config saved when CLI options provided
- **Defaults**: Fallback to defaults if config file missing or invalid

### Path Resolution

- **Relative Paths**: Resolved relative to current working directory
- **Absolute Paths**: Used as-is
- **Directory Creation**: Missing directories created automatically
- **Validation**: Path validation with helpful error messages

### Model Support

- **OpenAI Models**: gpt-4o, gpt-3.5-turbo, etc.
- **Per-function**: Model parameter passed to all translation functions
- **Cost Tracking**: Token usage and cost estimation included

## Error Handling

### Common Scenarios

- **Invalid directory**: Creates directory or shows helpful error
- **Invalid model**: Shows available models or uses default
- **Missing config**: Uses defaults and creates config on first save
- **Invalid JSON**: Shows error and uses defaults

### Best Practices

- **Start Simple**: Use defaults first, then customize as needed
- **Project-specific**: Each project can have its own configuration
- **Cost Awareness**: Choose appropriate model for your use case
- **Path Management**: Use relative paths for portability

## What's Next

This Phase 1 implementation provides the foundation for:

- **Phase 2**: Enhanced project structure support and auto-discovery
- **Phase 3**: Advanced configuration options and project-specific contexts
- **Phase 4**: Additional CLI commands and developer experience improvements

The system is now ready to handle translation files in any directory structure while maintaining full backward compatibility.
