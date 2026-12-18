# API presets for AI Analysis

The desktop app sends annotation JSON and images in a separate API request and returns editable plain-text modification instructions. The vision model interprets pixel positions, drags, and resizes as object identity and intended layout. The main agent conversation receives only natural language; geometry JSON and images stay in the analysis request and are not copied into the text output.

Presets live in `features/ai-text/resources/provider-presets.json` and ship as app resources. Choosing a provider fills base URL, protocol, and default vision model; you add an API key from that vendor’s developer platform. URL and model are editable; presets do not guarantee the account has the model enabled or funded.

`name` / `note` and `nameEn` / `noteEn` are display strings for localized UIs; both languages share the same URLs, models, and protocols.

## Presets and official references

Verified on **2026-10-28 (Asia/Hong_Kong)**. URLs are base URLs; the client appends `/responses`, `/chat/completions`, or `/messages` per protocol.

| Preset | Base URL | Default model | Protocol | Official reference |
| --- | --- | --- | --- | --- |
| OpenAI | `https://api.openai.com/v1` | `gpt-6.1-sol` | Responses | [Vision](https://developers.openai.com/api/docs/guides/images-vision), [Model](https://developers.openai.com/api/docs/models/gpt-6.1-sol) |
| Claude | `https://api.anthropic.com/v1` | `claude-sonnet-5-5` | Anthropic Messages | [Models](https://platform.claude.com/docs/en/models/overview), [Vision](https://platform.claude.com/docs/en/build-with-claude/vision) |
| DeepSeek | `https://api.deepseek.com` | `deepseek-flash` | Chat Completions | [Vision](https://api-docs.deepseek.com/guides/vision/), [Base URL](https://api-docs.deepseek.com/) |
| GLM (China) | `https://open.bigmodel.cn/api/paas/v4` | `glm-4.6v` | Chat Completions | [glm-4.6v](https://docs.bigmodel.cn/cn/guide/models/vlm/glm-4.6v) |
| GLM / Z.AI (global) | `https://api.z.ai/api/paas/v4` | `glm-4.6v` | Chat Completions | [Vision](https://docs.z.ai/guides/vlm/glm-4.6v), [API](https://docs.z.ai/api-reference/introduction) |
| Kimi (China) | `https://api.moonshot.cn/v1` | `kimi-k3` | Chat Completions | [Chat API](https://platform.kimi.com/docs/api/chat), [Models](https://platform.kimi.com/docs/models) |
| Kimi (global) | `https://api.moonshot.ai/v1` | `kimi-k3` | Chat Completions | [Chat API](https://platform.kimi.ai/docs/api/chat), [Models](https://platform.kimi.ai/docs/models) |
| Custom | User supplied | User supplied | Any of three | Per vendor multimodal docs |

Current `deepseek-flash` supports images; the old assumption that DeepSeek API is text-only no longer applies. Retired name `deepseek-v4-flash-vision-exp` is not the default for new setups.

Kimi’s model list states K2 stops for new users from 2026-10-31 and plans sunset by end of December. New-user presets use supported `kimi-k3`, not `kimi-k2.5` or `kimi-k2.6`. Re-check official lists when updating models instead of copying third-party configs.

## Standard API vs Coding Plan

- GLM presets use the open platform `/api/paas/v4`, not `/api/coding/paas/v4` or Coding Plan’s Anthropic-compatible endpoint. This feature submits images and text directly to vision models; Coding Plan mappings and vision MCP are not the same interface.
- Kimi presets use Moonshot’s standard API; Kimi Code `/coding/` and `kimi-for-coding` are a different product. Kimi documents standard API metering separately from Kimi membership, Kimi Business, and Kimi Code: [product overview](https://www.kimi.ai/help/kimi-api/api-overview).
- China and global endpoints are listed separately. Whether keys, accounts, models, and balances are shared is determined by each console; the app does not auto-switch region or provider.
- OpenAI Platform and Claude Console API keys follow each platform’s API rules; consumer chat subscriptions are not API credentials.

## Key storage

Uses [QtKeychain 0.15.0](https://github.com/frankosterfeld/qtkeychain/tree/0.15.0) system credential storage. CMake pins the upstream archive and SHA-256, links statically, Modified BSD (BSD-3-Clause); license and source ship under `licenses/qtkeychain`, see `packaging/THIRD-PARTY-NOTICES.md`. API keys are not stored in plain settings; there is no plaintext fallback. Key draft, URL, model, and timeout save together via **Save settings** at the bottom; **Cancel** discards unsaved edits.

## CC Switch reuse scope

Source: [farion1231/cc-switch](https://github.com/farion1231/cc-switch), pinned commit **`983113a132ab1754e6bb1fab3994fb3b23d15f62`**, MIT, Copyright (c) 2025 Jason Young.

This feature takes official vendors and regional data from mature presets and maps layout to desktop JSON:

- [`src/config/claudeProviderPresets.ts`](https://github.com/farion1231/cc-switch/blob/983113a132ab1754e6bb1fab3994fb3b23d15f62/src/config/claudeProviderPresets.ts): `name`, `websiteUrl`, `apiFormat`, and regional grouping; this app adds `note` and `docsUrl` from vendor docs, not promotional URLs.
- [`src/config/codexProviderPresets.ts`](https://github.com/farion1231/cc-switch/blob/983113a132ab1754e6bb1fab3994fb3b23d15f62/src/config/codexProviderPresets.ts): `base_url`, model fields, and `endpointCandidates`, especially Kimi China/global `/v1` and `kimi-k3`. Each entry has one explicit URL; no automatic latency-based switching.

Fields map as `name → name`, `base_url/endpointCandidates → baseUrl`, `model → model`, `apiFormat → protocol`. Protocol names normalize to `responses`, `chat-completions`, `anthropic-messages`. CC Switch targets coding agents; GLM models and endpoints here follow official vision API docs, not coding models with context suffixes.

Sponsors, promo URLs, affiliate parameters, OAuth proxies, account switching, databases, and full proxy stacks were not copied. API requests use EditHere’s existing Qt Network runtime; CC Switch or another local proxy is not required.

Full upstream MIT license: `packaging/licenses/cc-switch/LICENSE`; attribution in `packaging/THIRD-PARTY-NOTICES.md`.