# Contributing to TasHelix Translation Generator

We welcome contributions! This guide will help you get started.

## Development Setup

1. **Fork and clone the repository**

    ```bash
    git clone https://github.com/your-username/translation-generator.git
    cd translation-generator
    ```

2. **Install dependencies**

    ```bash
    npm install
    ```

3. **Run in development mode**
    ```bash
    npm run dev -- --help
    ```

## Development Workflow

### Building the Project

```bash
# Build once
npm run build

# Build and watch for changes
npm run build:watch
```

### Testing Your Changes

```bash
# Test the built CLI
node dist/main.js --help

# Test specific commands
node dist/main.js init --help
node dist/main.js version
```

### Code Quality

```bash
# Check TypeScript types
npm run check-ts

# Run linting (if available)
npm run lint
```

## Project Structure

```
src/
├── main.ts              # CLI entry point
├── index.ts             # Library exports
├── translation-manager.ts # Core translation logic
├── config/
│   └── config.ts        # Configuration management
├── ai/
│   └── translate.ts     # AI translation functionality
└── types/               # TypeScript type definitions
```

## Making Changes

### Adding New CLI Commands

1. Create the command in `src/main.ts`
2. Add the handler logic
3. Update tests if needed
4. Update README.md with usage examples

### Adding New Features

1. Implement the feature in the appropriate module
2. Export from `src/index.ts` if it's a public API
3. Add TypeScript types in `src/types/`
4. Update documentation

### Fixing Bugs

1. Write a test that reproduces the bug (if possible)
2. Fix the bug
3. Ensure the test passes
4. Update documentation if needed

## Pull Request Process

1. **Create a feature branch**

    ```bash
    git checkout -b feature/your-feature-name
    ```

2. **Make your changes**

    - Follow existing code style
    - Add tests for new functionality
    - Update documentation

3. **Test your changes**

    ```bash
    npm run build
    npm run check-ts
    # Test manually with different scenarios
    ```

4. **Commit your changes**

    ```bash
    git add .
    git commit -m "feat: add your feature description"
    ```

5. **Push and create PR**
    ```bash
    git push origin feature/your-feature-name
    ```

## Commit Message Format

We follow conventional commits:

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Build process or auxiliary tool changes

Examples:

```
feat: add support for multiple AI providers
fix: resolve configuration file loading issue
docs: update README with new examples
```

## Code Style Guidelines

- Use TypeScript for all code
- Follow existing naming conventions
- Add JSDoc comments for public APIs
- Use descriptive variable and function names
- Keep functions small and focused

## Testing Guidelines

- Test CLI commands manually
- Verify configuration handling
- Test error scenarios
- Ensure cross-platform compatibility

## Documentation

When adding features, please update:

- README.md with usage examples
- JSDoc comments in code
- TypeScript type definitions
- Any relevant guides

## Questions or Issues?

- Open an issue for bugs or feature requests
- Start a discussion for questions
- Reach out to maintainers for guidance

Thank you for contributing! 🎉
