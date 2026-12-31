# Later: CLIs outside data

Parked ideas. Each group needs its own use cases, so add one industry at a time. `industry` is already a field on every tool in `src/data/clis.ts`; the site needs an industry filter once there are two.

| Industry | Tools | Use cases to compare |
|---|---|---|
| AI coding agents | Claude Code, Codex CLI, Gemini CLI, Aider, OpenCode | Headless runs, JSON output, permissions, MCP, resuming sessions |
| Local AI models | Ollama, llama.cpp, LM Studio (`lms`), `llm` | Pull a model, chat, serve an API, structured output |
| Cloud providers | `aws`, `gcloud`, `az` | Sign in, switch accounts, copy to storage, tail logs |
| App hosting | Vercel, Netlify, Wrangler, Fly, Railway | Deploy, preview, set secrets, roll back, tail logs |
| Infrastructure as code | Terraform, OpenTofu, Pulumi | Plan, apply, import, detect drift |
| Containers | Docker, Podman, nerdctl | Build, run, compose, clean up |
| Kubernetes | `kubectl`, Helm, k9s, Kustomize | Apply, inspect, debug, roll back |
| JavaScript packages | npm, pnpm, Yarn, Bun | Install, workspaces, run scripts, audit |
| Python packages | uv, pip, Poetry, Pixi | Create environments, lock, run tools, publish |
| Git hosting | `gh`, `glab` | Pull requests, CI runs, releases, API calls |
| Search and files | ripgrep, grep, ag, fd, find | Search, filter, replace, ignore rules |
| HTTP clients | curl, HTTPie, xh, Hurl | Send JSON, authenticate, download, test |
| JSON and YAML | jq, yq, jaq, gojq, dasel | Filter, reshape, edit in place, convert |
| Media | FFmpeg, ImageMagick, `vips` | Convert, resize, trim, batch |
| Security scanning | Trivy, Grype, Semgrep, Gitleaks | Scan images, code and secrets; CI output |
| Payments | Stripe CLI and others | Trigger events, forward webhooks, tail logs |

Best first pick: **JavaScript or Python packages**. Every tool does the same few jobs with different commands, which suits this format.
