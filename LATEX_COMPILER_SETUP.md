# Isolated LaTeX Compiler Setup

## Architecture
The LaTeX compiler runs in a separate Docker container (`services/latex-compiler/`) using Tectonic (`--untrusted`), never inside the Next.js application process.

## Running Locally with Docker
```powershell
docker compose up -d latex-compiler
```

## Security Controls
- Read-only root filesystem (`read_only: true`) with `/tmp` tmpfs (`noexec,nosuid`).
- Dropped Linux capabilities (`cap_drop: [ALL]`) and `no-new-privileges:true`.
- CPU (`1.0`) and memory (`512M`) limits, 15s compilation timeout.
- Blocks `\write18`, `\immediate\write`, `\openout`, `\openin`, and absolute path `\input`/`\include`.
- Shared secret authentication via `x-compiler-key` (`LATEX_COMPILER_API_KEY`).
