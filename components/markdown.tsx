import ReactMarkdown from "react-markdown";

import { cn } from "@/lib/utils";

// Markdown with code blocks styled for both themes. Paragraphs keep single line breaks,
// so poems and addresses show on separate lines.
export const Markdown = ({ children, className }: { children: string; className?: string }) => (
  <ReactMarkdown
    className={cn("text-sm leading-7 overflow-hidden min-w-0 [&_p]:whitespace-pre-line [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5", className)}
    components={{
      pre: ({ node, ...props }) => (
        <div className="overflow-auto w-full my-3 rounded-lg bg-ink text-white/90 dark:bg-black/30 p-3 text-[13px]">
          <pre {...props} />
        </div>
      ),
      code: ({ node, className: cls, ...props }) => (
        <code className={cn("rounded px-1 py-0.5 bg-muted font-mono text-[0.9em]", cls)} {...props} />
      ),
    }}
  >
    {children}
  </ReactMarkdown>
);
