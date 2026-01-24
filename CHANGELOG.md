# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-01-13

### Added
- **Core Engine:** Privacy-first, offline-capable code completion engine.
- **Model Support:** Integrated support for GGUF models (DeepSeek, CodeLlama, Phi-3).
- **Architecture:** Monorepo structure with specialized packages (`core`, `shared`, `features/*`).
- **Performance:** Native acceleration via `@inline/accelerator` (C++) and `@inline/analyzer` (Rust).
- **UI:** VS Code native side panel for model management and settings.
- **Context:** Tree-sitter powered context awareness for 40+ languages.

### Fixed
- Build system stability improvements (composite project references, reliable clean builds).
- Module resolution issues in `navigation` and `events` packages.

### Security
- Established security policy and reporting guidelines in `SECURITY.md`.
