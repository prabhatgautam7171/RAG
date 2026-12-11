"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MessageContentProps {
  content: string;
}

export default function MessageContent({
  content,
}: MessageContentProps) {
  return (
    <div className="prose prose-invert max-w-none
      prose-headings:font-bold
      prose-headings:tracking-tight
      prose-h1:text-xl
      prose-h2:text-lg
      prose-h3:text-base
      prose-p:text-slate-300
      prose-p:leading-7
      prose-strong:text-white
      prose-li:text-slate-300
      prose-a:text-blue-400
      prose-blockquote:border-blue-500
      prose-blockquote:text-slate-400
      prose-code:text-blue-300
      prose-pre:bg-[#080b12]
      prose-table:text-sm">

      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
