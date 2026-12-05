import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';
import type { Components } from 'react-markdown';

interface MarkdownRendererProps {
  content: string;
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const lang = match?.[1] || 'kode';
  const rawCode = String(children ?? '').replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#2B4366] bg-[#07111F]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#152742]/70 border-b border-[#2B4366] text-xs font-mono text-[#94A8C4]">
        <span>{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs text-[#94A8C4] hover:text-[#2DD4BF] transition-colors cursor-pointer whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#2DD4BF]" />
              <span className="text-[#2DD4BF]">Disalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Salin kode</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-[13px] leading-relaxed font-mono text-[#EBF2FA]">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

const markdownComponents: Components = {
  p: ({ children }) => (
    <p className="mb-3 last:mb-0 leading-[1.65] text-[#EBF2FA]">{children}</p>
  ),
  h1: ({ children }) => (
    <h1 className="text-lg font-semibold text-[#EBF2FA] mt-4 mb-2 first:mt-0 font-display">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-base font-semibold text-[#EBF2FA] mt-4 mb-2 first:mt-0 font-display">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-[15px] font-semibold text-[#2DD4BF] mt-3 mb-1.5 first:mt-0 font-display">
      {children}
    </h3>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 mb-3 last:mb-0 space-y-1.5 text-[#EBF2FA]">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 mb-3 last:mb-0 space-y-1.5 text-[#EBF2FA]">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-[#EBF2FA]">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-[#EBF2FA]/90">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 rounded-lg border border-[#2B4366] bg-[#152742]/50 px-4 py-2.5 text-[#94A8C4]">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#2DD4BF] underline underline-offset-4 hover:text-[#5EEAD4] transition-colors"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-4 border-[#2B4366]" />,
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-lg border border-[#2B4366]">
      <table className="w-full text-left text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-[#152742] text-[#EBF2FA] font-medium">{children}</thead>
  ),
  th: ({ children }) => (
    <th className="px-3 py-2 border-b border-[#2B4366] text-xs font-mono">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 border-b border-[#2B4366]/60 text-[#EBF2FA]/90">
      {children}
    </td>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const isBlock = Boolean(className?.includes('language-')) || String(children).includes('\n');
    if (isBlock) {
      return <CodeBlock className={className}>{children}</CodeBlock>;
    }
    return (
      <code className="px-1.5 py-0.5 rounded bg-[#152742] border border-[#2B4366] text-[#2DD4BF] font-mono text-[13px]">
        {children}
      </code>
    );
  },
};

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="text-[15px] break-words">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
