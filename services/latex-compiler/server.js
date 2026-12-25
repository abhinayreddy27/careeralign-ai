const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");

const app = express();
app.use(express.json({ limit: "2mb" }));

const PORT = Number(process.env.PORT || 4001);
const API_KEY = process.env.LATEX_COMPILER_API_KEY || "";
const COMPILE_TIMEOUT_MS = 35000;

const FORBIDDEN_PATTERNS = [
  /\\write18/i,
  /\\immediate\s*\\write/i,
  /\\openout/i,
  /\\openin/i,
  /\\input\s*\{\s*\/etc/i,
  /\\include\s*\{\s*\//i,
];

function isSafePath(relPath) {
  if (!relPath || relPath.startsWith("/") || relPath.startsWith("\\")) return false;
  if (relPath.includes("..") || relPath.includes("\0")) return false;
  return /\.(tex|bib|cls|sty|txt)$/i.test(relPath);
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", compiler: "tectonic" });
});

app.post("/compile", async (req, res) => {
  if (process.env.NODE_ENV === "production" && !API_KEY) {
    return res.status(503).json({
      error: "LATEX_COMPILER_API_KEY must be configured in production.",
    });
  }
  if (API_KEY && req.headers["x-compiler-key"] !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized compiler request." });
  }

  const { files, entryFile = "main.tex" } = req.body || {};
  if (!Array.isArray(files) || files.length === 0 || files.length > 25) {
    return res.status(400).json({ error: "Invalid project files array." });
  }

  if (!isSafePath(entryFile)) {
    return res.status(400).json({ error: "Invalid entry file path." });
  }

  for (const f of files) {
    if (!f || typeof f.path !== "string" || typeof f.content !== "string") {
      return res.status(400).json({ error: "Malformed file entry." });
    }
    if (!isSafePath(f.path)) {
      return res.status(400).json({ error: `Disallowed file path: ${f.path}` });
    }
    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.test(f.content)) {
        return res.status(400).json({
          error: `Forbidden LaTeX primitive detected in ${f.path}.`,
        });
      }
    }
  }

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "calatex-"));
  try {
    for (const f of files) {
      const target = path.join(workDir, f.path);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, f.content, "utf-8");
    }

    const entryPath = path.join(workDir, entryFile);
    const result = await new Promise((resolve) => {
      const child = execFile(
        "tectonic",
        ["-X", "compile", entryPath, "--outdir", workDir, "--untrusted", "-C"],
        { timeout: COMPILE_TIMEOUT_MS, maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          resolve({
            ok: !error,
            log: `${stdout || ""}\n${stderr || ""}`.trim(),
          });
        }
      );
      req.on("close", () => {
        if (!res.writableEnded) {
          child.kill("SIGKILL");
        }
      });
    });

    const pdfName = entryFile.replace(/\.tex$/i, ".pdf");
    const pdfPath = path.join(workDir, pdfName);

    if (!result.ok) {
      return res.status(422).json({
        success: false,
        log: result.log || "Compilation failed.",
      });
    }

    const pdfBuffer = await fs.readFile(pdfPath);
    if (pdfBuffer.byteLength > 10 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        log: "Compiled PDF exceeds 10 MB output size limit.",
      });
    }
    return res.json({
      success: true,
      log: result.log || "Compiled successfully.",
      pdfBase64: pdfBuffer.toString("base64"),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      log: err instanceof Error ? err.message : "Internal compiler error.",
    });
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
});

app.listen(PORT, () => {
  console.log(`Isolated LaTeX compiler listening on port ${PORT}`);
});
