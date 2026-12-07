'use client';

import React from 'react';

/**
 * Renderizador React seguro para Markdown de guías técnicas (SCR-024).
 * No utiliza `dangerouslySetInnerHTML` ni evalúa HTML arbitrario (prevención XSS).
 * Soporta encabezados `#` / `##` / `###`, listas `- ` / `1. `, bloques ```...```,
 * negrita `**...**` y código inline `` `...` ``.
 */

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-gray-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-brand-secondary"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function SafeMarkdownView({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Bloque de código ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consumir cierre ```
      elements.push(
        <pre
          key={`pre-${i}`}
          className="overflow-x-auto rounded-brand border border-border bg-muted p-3 font-mono text-xs text-foreground"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Encabezados #, ##, ###
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={`h4-${i}`} className="font-heading text-sm font-semibold text-gray-900 pt-2">
          {renderInline(trimmed.slice(4), `h4-${i}`)}
        </h4>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h3
          key={`h3-${i}`}
          className="font-heading text-base font-bold text-brand-secondary pt-3 border-b border-gray-200 pb-1"
        >
          {renderInline(trimmed.slice(3), `h3-${i}`)}
        </h3>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="font-heading text-lg font-bold text-brand-secondary pt-2">
          {renderInline(trimmed.slice(2), `h2-${i}`)}
        </h2>
      );
      i++;
      continue;
    }

    // Lista desordenada -
    if (trimmed.startsWith('- ')) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2));
        i++;
      }
      elements.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1.5 pl-5 text-sm text-gray-800">
          {items.map((item, idx) => (
            <li key={`uli-${idx}`}>{renderInline(item, `uli-${i}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Lista ordenada 1.
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1.5 pl-5 text-sm text-gray-800">
          {items.map((item, idx) => (
            <li key={`oli-${idx}`}>{renderInline(item, `oli-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Párrafo estándar
    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('- ') &&
      !lines[i].trim().startsWith('```') &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i].trim());
      i++;
    }
    elements.push(
      <p key={`p-${i}`} className="text-sm leading-relaxed text-gray-800">
        {renderInline(paragraphLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <div className="space-y-3">{elements}</div>;
}
