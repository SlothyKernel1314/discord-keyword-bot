# Changelog

All notable changes to this project will be documented in this file.

## [1.0.1] - 2026-03-15

### Fixed
- Fixed regex grouping bug in multi-variant patterns (word boundaries now apply correctly to all alternatives)
- Added `TZ=Europe/Paris` to docker-compose.yml for consistent log timestamps
- Added `tzdata` package to Dockerfile for Alpine timezone support

### Changed
- Removed duplicate trigger examples from triggers.json

## [1.0.0] - 2026-03-15

### Added
- Initial release
- Simple word detection with automatic word boundaries
- Regex support for plurals, conjugations, and multi-word patterns
- Multiple random replies per trigger
- Channel filtering via config
- Anti-loop protection (ignores bot messages)
- Hot-reload of triggers.json without container restart
- Separate config files (config.json + triggers.json)
- Docker deployment with docker-compose
- Comprehensive documentation
