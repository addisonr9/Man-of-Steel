# Man of Steel Training
Offline-first workout tracker and experimental camera form coach. Static PWA; no build step.

## Development
Run `python -m http.server 8000` from the repository root and open localhost:8000. Use a secure context for camera access. Run `node --test` (Node 22 recommended). Production is `main`; make changes on a feature branch and open a pull request.

## Documentation
- [Architecture](docs/ARCHITECTURE.md)
- [Storage contract](docs/DATA.md)
- [Development rules](AGENTS.md)
- [Changelog](CHANGELOG.md)

Back up profiles before testing upgrades. Never commit personal backups or camera recordings. Real-device testing is required for camera and offline behavior.
