# TasHelix Translation Generator

A powerful CLI tool for managing translations across multiple languages using AI. Supports any project structure and provides flexible configuration options.

## 🚀 Features

- **AI-Powered Translations**: Uses OpenAI models for accurate translations
- **Flexible Directory Structure**: Works with any project layout
- **Configurable AI Models**: Choose between gpt-4o, gpt-4o-mini, or gpt-3.5-turbo
- **Smart Configuration**: Auto-saves settings with CLI overrides
- **Cross-Platform**: Works on Windows, macOS, and Linux
- **YAML-Based**: Human-readable translation files

## 📦 Installation

```bash
# Install globally
npm install -g @tashelix/translation-generator

# Or use with npx (no installation required)
npx @tashelix/translation-generator --help
```

## 🔧 Quick Start

### 1. Initialize your project

```bash
# Set up configuration (optional - will use defaults if skipped)
translations init --dir ./src/i18n --model gpt-4o

# This creates a translation.config.json file:
# {
#   "translationDir": "./src/i18n",
#   "model": "gpt-4o"
# }
```

### 2. Add your first translation key

```bash
# Add a new translation key
translations key add WELCOME "Welcome to our app" "Main greeting message"

# This creates/updates:
# - translations.yaml (with key descriptions)
# - en.yaml (with English text)
# - Generates translations for all configured languages
```

### 3. Add more languages

```bash
# Add new languages
translations lang add fr  # French
translations lang add es  # Spanish
translations lang add de  # German
```

## 📚 Usage

### Global Options

All commands support these optional global options:

- `--dir <path>`: Specify translation directory
- `--model <model>`: Specify AI model (gpt-4o, gpt-3.5-turbo, etc.)
- `--verbose`: Show detailed output
- `--quiet`: Minimal output

### Commands

#### `init` - Initialize Configuration

```bash
# Interactive setup
translations init

# With options
translations init --dir ./locales --model gpt-3.5-turbo
```

#### `key` - Manage Translation Keys

```bash
# Add a new key
translations key add BUTTON_SAVE "Save" "Save button text"

# Add with custom settings
translations --model gpt-4o key add MENU_HOME "Home" "Navigation menu item"

# Delete a key
translations key delete OLD_BUTTON
```

#### `lang` - Manage Languages

```bash
# Add a new language
translations lang add fr

# Add multiple languages (run command multiple times)
translations lang add de
translations lang add es
translations lang add it
```

## 🔧 Configuration

### Configuration File

The tool uses `translation.config.json` for persistent settings:

```json
{
    "translationDir": "./src/i18n",
    "model": "gpt-4o"
}
```

### Supported AI Models

- `gpt-4o` (recommended, balanced cost/quality)
- `gpt-4o-mini` (fastest, lowest cost)
- `gpt-3.5-turbo` (legacy, good for simple translations)### Directory Structure

The tool creates and maintains this structure:

```
your-project/
├── translation.config.json
├── src/i18n/                    # or your custom directory
│   ├── translations.yaml        # key descriptions
│   ├── en.yaml                 # English translations
│   ├── fr.yaml                 # French translations
│   └── es.yaml                 # Spanish translations
```

### File Formats

**translations.yaml** - Key descriptions for AI context:

```yaml
WELCOME: "Main greeting message shown on app launch"
BUTTON_SAVE: "Text for the primary save button"
ERROR_NETWORK: "Error message when network request fails"
```

**en.yaml** - English source text:

```yaml
WELCOME: "Welcome to our app"
BUTTON_SAVE: "Save"
ERROR_NETWORK: "Network connection failed"
```

**fr.yaml** - French translations:

```yaml
WELCOME:
    value: "Bienvenue dans notre application"
    source: "ai"
BUTTON_SAVE:
    value: "Enregistrer"
    source: "ai"
ERROR_NETWORK:
    value: "Échec de la connexion réseau"
    source: "ai"
```

## 🔐 Environment Variables

```bash
# OpenAI API Key (required)
export OPENAI_API_KEY="sk-your-api-key-here"
```

## 🧪 Examples

### Next.js Project

```bash
cd my-next-app
translations init --dir ./src/locales
translations key add PAGE_TITLE "Home Page" "Title for the home page"
translations lang add fr
translations lang add es
```

### Vue.js Project

```bash
cd my-vue-app
translations init --dir ./src/i18n
translations key add NAVBAR_ABOUT "About" "About page link in navigation"
translations lang add de
translations lang add it
```

### Express.js API

```bash
cd my-api
translations init --dir ./locales
translations key add ERROR_VALIDATION "Validation failed" "Generic validation error message"
translations lang add fr
translations lang add es
```

## 🐛 Troubleshooting

### Common Issues

1. **API Key Missing**

    ```bash
    export OPENAI_API_KEY="sk-your-key"
    ```

2. **Permission Errors**

    ```bash
    # Make sure directory is writable
    chmod 755 ./src/translations
    ```

3. **Configuration Issues**
    ```bash
    # Check your configuration
    translations init --verbose
    ```

### Debug Mode

```bash
# Enable verbose logging
translations --verbose key add DEBUG "Debug" "Debug message"
```

## 📝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- � [Email Support](mailto:viet.hoangdo@trinoor.com) - Contact us for help, report bugs or request features
