# Modified version — WilliamTrung

This repository is a **modified version of [EditHere](https://github.com/Inginnng/EditHere)**
by Inginnng, maintained by **WilliamTrung** for internal noncommercial team feedback.
It is not an official EditHere release and is not endorsed by the original author.

License: PolyForm Noncommercial 1.0.0 (see [LICENSE](LICENSE) and [NOTICE](NOTICE)) — unchanged.

## Changes from upstream
- `team/` — team feedback hub: server, inbox, CLI, MCP endpoint, agent skill (see [team/README.md](team/README.md)).
- `web/src/team-bridge.js`, `web/EditHere.team.html` — web build that sends annotations to the hub.
- `Dockerfile.team`, `docker-compose.yml` — deployment of the hub.
- `docs/plans/` — design and task records.
