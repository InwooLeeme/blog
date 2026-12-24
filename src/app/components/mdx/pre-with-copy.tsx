"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import { Check, Copy } from 'lucide-react';
import { useT } from '../LocaleProvider';

const LANGUAGE_LABELS: Record<string, string> = { cpp: 'C++', python: 'Python', bash: 'Bash', tsx: 'TSX', yaml: 'YAML', groovy: 'Groovy', powershell: 'PowerShell' };

type PreProps = HTMLAttributes<HTMLPreElement> & { 'data-language'?: string; 'data-lines'?: number | string; collapsible?: boolean };

export function ArticlePre(props: PreProps) {
  return <PreWithCopy {...props} collapsible />;
}

export default function PreWithCopy({ className = '', children, collapsible = false, ...props }: PreProps) {
  const t = useT();
  const codeId = useId();
  const [expanded, setExpanded] = useState(false);
  const lineCount = Number(props['data-lines'] ?? 0);
  const foldable = collapsible && lineCount > 20;
  const language = props['data-language'] ?? 'plaintext';
  const isText = ['plaintext', 'text', 'txt'].includes(language);
  const preRef = useRef<HTMLPreElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function onCopy() {
    if (timer.current) clearTimeout(timer.current);
    try {
      const text = preRef.current?.querySelector('code')?.textContent ?? preRef.current?.textContent ?? '';
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    timer.current = setTimeout(() => setStatus('idle'), 3000);
  }

  return <div className="code-block my-6 min-w-0" data-folded={foldable && !expanded ? "true" : undefined} data-numbered={!isText && lineCount >= 5 ? "true" : undefined}>
    <div className="code-block__head">
      <span className="code-block__lang">{isText ? t('detail.code') : LANGUAGE_LABELS[language] ?? language}</span>
      {foldable && <button type="button" aria-expanded={expanded} aria-controls={codeId} onClick={() => setExpanded(!expanded)} className="min-h-11 px-2 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{t(expanded ? 'detail.collapseCode' : 'detail.expandCode', { n: lineCount })}</button>}
      <button type="button" onClick={onCopy} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">{status === 'copied' ? <Check aria-hidden className="size-4 text-accent-brand" /> : <Copy aria-hidden className="size-4 text-muted-foreground" />}{status === 'copied' ? t('post.copied') : t('detail.copyCode')}</button>
      <span role="status" aria-live="polite" className={status === 'failed' ? 'w-full pb-2 text-sm text-foreground' : 'sr-only'}>{status === 'copied' ? t('post.copied') : status === 'failed' ? t('detail.copyFailed') : ''}</span>
    </div>
    {foldable && !expanded && <p className="code-preview-label border-x px-3 text-xs text-muted-foreground">{t('detail.codePreview', { n: lineCount })}</p>}
    <pre {...props} id={codeId} ref={preRef} tabIndex={0} aria-label={t('detail.codeScroll')} className={`overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring ${className}`}>{children}</pre>
  </div>;
}
