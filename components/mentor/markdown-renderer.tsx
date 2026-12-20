"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

function isSafeHref(href: string): boolean {
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("/")
  );
}

function formatMathReadable(expr: string): string {
  return expr
    .replace(/\\mathcal\{([^}]+)\}/g, "$1")
    .replace(/\\text\{([^}]+)\}/g, "$1")
    .replace(/\\times/g, "×")
    .replace(/\\cdot/g, "·")
    .replace(/\\le/g, "≤")
    .replace(/\\ge/g, "≥")
    .replace(/\\ne/g, "≠")
    .replace(/\\to/g, "→")
    .replace(/\\approx/g, "≈")
    .replace(/\\log/g, "log")
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, "($1)/($2)")
    .trim();
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const normalized = text
    .replace(/\\\(([^)]+)\\\)/g, (_, inner: string) => `$${inner}$`)
    .replace(/\\\[([^\]]+)\\\]/g, (_, inner: string) => `$${inner}$`);
  const tokenRegex =
    /(\*\*[^*]+\*\*|`[^`]+`|\$[^$\n]+\$|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(normalized.slice(lastIndex, match.index));
    }
    const token = match[0];

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-[#101C35]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="rounded-md bg-[#F0F5F3] px-1.5 py-0.5 font-mono text-[12.5px] font-medium text-[#101C35]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("$") && token.endsWith("$")) {
      nodes.push(
        <span
          key={key++}
          className="mx-0.5 inline-block rounded bg-[#ECFDF5] px-1.5 py-0.5 font-mono text-[12.5px] text-[#065F46]"
        >
          {formatMathReadable(token.slice(1, -1))}
        </span>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const href = linkMatch?.[2];
      if (linkMatch && href && isSafeHref(href)) {
        nodes.push(
          <a
            key={key++}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={
              href.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            className="font-medium text-[#00A878] underline decoration-[#00A878]/40 underline-offset-2 hover:text-[#047857]"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key++} className="italic text-[#334155]">
          {token.slice(1, -1)}
        </em>,
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < normalized.length) {
    nodes.push(normalized.slice(lastIndex));
  }
  return nodes;
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-[18px] border border-[#1E293B] bg-[#101C35] shadow-sm">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0B1427] px-3.5 py-2">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B8F2D0]">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white transition hover:bg-white/20"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#4ADE80]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto px-3.5 py-3">
        <pre className="font-mono text-[12.5px] leading-relaxed text-[#E2E8F0]">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

type ParsedBlock =
  | { type: "code"; lang: string; content: string }
  | { type: "math"; content: string }
  | { type: "heading"; level: number; content: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "paragraph"; content: string };

function parseMarkdownBlocks(raw: string): ParsedBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.trim().startsWith("```")) {
        codeLines.push(lines[i]!);
        i += 1;
      }
      i += 1;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }

    // Display math block
    if (trimmed.startsWith("$$")) {
      const mathLines: string[] = [];
      if (trimmed.length > 2 && trimmed.endsWith("$$")) {
        blocks.push({ type: "math", content: trimmed.slice(2, -2).trim() });
        i += 1;
        continue;
      }
      i += 1;
      while (i < lines.length && !lines[i]!.trim().endsWith("$$")) {
        mathLines.push(lines[i]!);
        i += 1;
      }
      i += 1;
      blocks.push({ type: "math", content: mathLines.join("\n").trim() });
      continue;
    }

    // Headings
    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      blocks.push({
        type: "heading",
        level: hMatch[1]!.length,
        content: hMatch[2]!,
      });
      i += 1;
      continue;
    }

    // Table
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      /^\|?[\s:|-]+\|/.test(lines[i + 1]!.trim())
    ) {
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, "")
          .replace(/\|$/, "")
          .split("|")
          .map((c) => c.trim());
      const headers = parseRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.trim().startsWith("|")) {
        rows.push(parseRow(lines[i]!));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith(">")) {
        quoteLines.push(lines[i]!.trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^[-*•]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i]!.trim())) {
        items.push(lines[i]!.trim().replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== "" &&
      !lines[i]!.trim().startsWith("```") &&
      !lines[i]!.trim().startsWith("$$") &&
      !/^(#{1,3})\s+/.test(lines[i]!.trim()) &&
      !lines[i]!.trim().startsWith(">") &&
      !/^[-*•]\s+/.test(lines[i]!.trim()) &&
      !/^\d+[.)]\s+/.test(lines[i]!.trim())
    ) {
      paraLines.push(lines[i]!);
      i += 1;
    }
    blocks.push({ type: "paragraph", content: paraLines.join(" ") });
  }

  return blocks;
}

export function MentorMarkdownRenderer({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="space-y-2.5 text-[14.5px] leading-[1.6] text-[#101C35]">
      {blocks.map((block, idx) => {
        if (block.type === "code") {
          return <CodeBlockCard key={idx} lang={block.lang} code={block.content} />;
        }
        if (block.type === "math") {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-2xl border border-[#DCE5E2] bg-[#F5F9F7] px-3.5 py-2.5 font-mono text-[13px] text-[#065F46]"
            >
              {block.content}
            </div>
          );
        }
        if (block.type === "heading") {
          const size =
            block.level === 1
              ? "text-[17px] font-bold"
              : block.level === 2
                ? "text-[15.5px] font-bold"
                : "text-[14.5px] font-semibold";
          return (
            <h3 key={idx} className={`${size} pt-1 tracking-tight text-[#101C35]`}>
              {renderInline(block.content)}
            </h3>
          );
        }
        if (block.type === "blockquote") {
          return (
            <blockquote
              key={idx}
              className="rounded-r-xl border-l-[3px] border-[#00A878] bg-[#F5F9F7] px-3 py-2 text-[13.5px] text-[#334155]"
            >
              {block.lines.map((l, j) => (
                <p key={j}>{renderInline(l)}</p>
              ))}
            </blockquote>
          );
        }
        if (block.type === "ul") {
          return (
            <ul key={idx} className="space-y-1.5 pl-4">
              {block.items.map((item, j) => (
                <li key={j} className="list-disc marker:text-[#00A878]">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === "ol") {
          return (
            <ol key={idx} className="space-y-1.5 pl-5">
              {block.items.map((item, j) => (
                <li
                  key={j}
                  className="list-decimal marker:font-semibold marker:text-[#00A878]"
                >
                  {renderInline(item)}
                </li>
              ))}
            </ol>
          );
        }
        if (block.type === "table") {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-2xl border border-[#DCE5E2] bg-white"
            >
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="bg-[#F5F9F7] text-[#101C35]">
                  <tr>
                    {block.headers.map((h, j) => (
                      <th
                        key={j}
                        className="border-b border-[#DCE5E2] px-3 py-2 font-semibold"
                      >
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="border-b border-[#F1F5F9] last:border-b-0"
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-[#334155]">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <p key={idx}>{renderInline(block.content)}</p>;
      })}
    </div>
  );
}
