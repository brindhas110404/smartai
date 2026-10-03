"use client";

interface ExamplePromptsProps {
  examples: string[];
  onPick: (example: string) => void;
  disabled?: boolean;
}

// Clickable starter prompts shown on each tool page.
export const ExamplePrompts = ({ examples, onPick, disabled }: ExamplePromptsProps) => (
  <div className="flex flex-wrap gap-2 mt-3">
    <span className="text-xs text-muted-foreground py-1.5">Try:</span>
    {examples.map((example) => (
      <button
        key={example}
        type="button"
        disabled={disabled}
        onClick={() => onPick(example)}
        className="text-xs border rounded-full px-3 py-1.5 hover:bg-muted transition disabled:opacity-50"
      >
        {example}
      </button>
    ))}
  </div>
);
