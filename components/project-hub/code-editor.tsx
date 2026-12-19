"use client";

import { useMemo, useRef, useState } from "react";

interface CodeEditorProps {
  filePath: string;
  value: string;
  savedValue: string;
  onChange: (nextValue: string) => void;
}

const KEYWORD_SET = new Set([
  "import",
  "from",
  "export",
  "default",
  "const",
  "let",
  "var",
  "function",
  "async",
  "await",
  "return",
  "if",
  "else",
  "elif",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "try",
  "catch",
  "except",
  "finally",
  "throw",
  "raise",
  "class",
  "interface",
  "type",
  "enum",
  "struct",
  "impl",
  "fn",
  "pub",
  "def",
  "pass",
  "with",
  "as",
  "in",
  "true",
  "false",
  "null",
  "undefined",
  "None",
  "True",
  "False",
  "SELECT",
  "FROM",
  "WHERE",
  "INSERT",
  "INTO",
  "UPDATE",
  "CREATE",
  "TABLE",
  "package",
  "func",
  "go",
  "defer",
  "final",
  "void",
]);

function detectLanguageLabel(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "ts":
    case "tsx":
      return "TypeScript";
    case "js":
    case "jsx":
    case "mjs":
      return "JavaScript";
    case "py":
      return "Python";
    case "json":
      return "JSON";
    case "sql":
      return "SQL";
    case "css":
      return "CSS";
    case "html":
      return "HTML";
    case "md":
      return "Markdown";
    case "sh":
      return "Shell";
    case "go":
      return "Go";
    case "rs":
      return "Rust";
    case "dart":
      return "Dart";
    case "java":
    case "kt":
      return ext === "kt" ? "Kotlin" : "Java";
    default:
      return ext ? ext.toUpperCase() : "Text";
  }
}

function tokenizeLine(line: string, isPythonLike: boolean) {
  const commentMarker = isPythonLike ? "#" : "//";
  const tokens: Array<{ text: string; className: string }> = [];
  let i = 0;

  while (i < line.length) {
    // Line comment
    if (line.startsWith(commentMarker, i)) {
      tokens.push({
        text: line.slice(i),
        className: "text-emerald-200/45 italic",
      });
      break;
    }

    // Double / Single / Backtick string
    const ch = line[i]!;
    if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === "\\") {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({
        text: line.slice(i, j),
        className: "text-amber-300",
      });
      i = j;
      continue;
    }

    // Identifier / Keyword
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[A-Za-z0-9_$]/.test(line[j]!)) {
        j += 1;
      }
      const word = line.slice(i, j);
      if (KEYWORD_SET.has(word)) {
        tokens.push({ text: word, className: "text-[#75C99A] font-semibold" });
      } else if (/^[A-Z]/.test(word)) {
        tokens.push({ text: word, className: "text-sky-300" });
      } else {
        tokens.push({ text: word, className: "text-[#E8F5E9]" });
      }
      i = j;
      continue;
    }

    // Number literal
    if (/\d/.test(ch)) {
      let j = i + 1;
      while (j < line.length && /[\d._a-fA-Fx]/.test(line[j]!)) {
        j += 1;
      }
      tokens.push({ text: line.slice(i, j), className: "text-cyan-300" });
      i = j;
      continue;
    }

    // Punctuation & whitespace
    tokens.push({ text: ch, className: "text-emerald-100/80" });
    i += 1;
  }

  if (tokens.length === 0) {
    tokens.push({ text: " ", className: "" });
  }
  return tokens;
}

export function MobileSyntaxCodeEditor({
  filePath,
  value,
  savedValue,
  onChange,
}: CodeEditorProps) {
  const [showDiff, setShowDiff] = useState(false);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lines = useMemo(() => value.split("\n"), [value]);
  const lineCount = Math.max(12, lines.length);
  const lang = useMemo(() => detectLanguageLabel(filePath), [filePath]);
  const isPythonLike =
    lang === "Python" || lang === "Shell" || filePath.endsWith(".yml") || filePath.endsWith(".yaml");
  const dirty = value !== savedValue;

  const diffRows = useMemo(() => {
    if (!showDiff) return [];
    const oldLines = savedValue.split("\n");
    const nextLines = value.split("\n");
    const maxLen = Math.max(oldLines.length, nextLines.length);
    const rows: Array<{ type: "same" | "add" | "del"; line: string; num: number }> = [];
    for (let idx = 0; idx < maxLen; idx += 1) {
      const a = oldLines[idx];
      const b = nextLines[idx];
      if (a === b && a !== undefined) {
        rows.push({ type: "same", line: a, num: idx + 1 });
      } else {
        if (a !== undefined) rows.push({ type: "del", line: a, num: idx + 1 });
        if (b !== undefined) rows.push({ type: "add", line: b, num: idx + 1 });
      }
    }
    return rows;
  }, [savedValue, showDiff, value]);

  function handleTextareaScroll(e: React.UIEvent<HTMLTextAreaElement>) {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="rounded-md bg-[var(--cg-surface-muted)] px-2 py-0.5 font-code text-[11px] font-semibold text-[var(--cg-text-muted)]">
          {lang} · {lines.length} lines
        </span>
        {dirty && (
          <button
            type="button"
            onClick={() => setShowDiff((v) => !v)}
            className="rounded-full border border-[var(--cg-border)] bg-[var(--cg-surface)] px-2.5 py-0.5 font-label text-[11px] font-semibold text-[var(--cg-primary)]"
          >
            {showDiff ? "Back to Editor" : "View Draft Diff"}
          </button>
        )}
      </div>

      {showDiff && dirty ? (
        <div className="max-h-[380px] overflow-auto rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-code-background)] p-3 font-code text-xs leading-5">
          {diffRows.map((row, idx) => (
            <div
              key={`${row.num}-${idx}`}
              className={`whitespace-pre px-2 ${
                row.type === "add"
                  ? "bg-emerald-500/15 text-emerald-200"
                  : row.type === "del"
                    ? "bg-red-500/15 text-red-300"
                    : "text-white/55"
              }`}
            >
              <span className="mr-2 inline-block w-4 select-none opacity-60">
                {row.type === "add" ? "+" : row.type === "del" ? "-" : " "}
              </span>
              {row.line || " "}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex h-[340px] overflow-hidden rounded-2xl border border-[var(--cg-border)] bg-[var(--cg-code-background)]">
          <div
            ref={gutterRef}
            aria-hidden="true"
            className="select-none overflow-hidden border-r border-white/10 px-2.5 py-3 text-right font-code text-xs leading-5 text-white/40 tabular-nums"
          >
            {Array.from({ length: lineCount }, (_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <pre
              ref={preRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-3 font-code text-xs leading-5"
            >
              {lines.map((line, lineIdx) => (
                <div key={lineIdx} className="min-h-[20px]">
                  {tokenizeLine(line, isPythonLike).map((tok, tokIdx) => (
                    <span key={tokIdx} className={tok.className}>
                      {tok.text}
                    </span>
                  ))}
                </div>
              ))}
            </pre>
            <textarea
              aria-label={`Editing ${filePath}`}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onScroll={handleTextareaScroll}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              wrap="off"
              className="relative z-10 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-3 font-code text-xs leading-5 text-transparent caret-[#75C99A] selection:bg-[#75C99A]/30 focus:outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
