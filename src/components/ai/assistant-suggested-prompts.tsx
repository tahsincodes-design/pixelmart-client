"use client";

import { ArrowUpRight } from "lucide-react";
import { AI_SUGGESTED_PROMPTS } from "@/features/ai/ai-search";

type AssistantSuggestedPromptsProps = {
  onSelect: (prompt: string) => void;
  label?: string;
  className?: string;
};

/** Natural-language example prompts as keyboard-operable chips. */
export function AssistantSuggestedPrompts({
  onSelect,
  label = "Suggested searches",
  className = "",
}: AssistantSuggestedPromptsProps) {
  return (
    <div className={className}>
      <p className="text-label text-secondary">{label}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {AI_SUGGESTED_PROMPTS.map((prompt) => (
          <li key={prompt} className="max-w-full">
            <button
              type="button"
              onClick={() => onSelect(prompt)}
              className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm border border-default bg-surface px-3 py-2 text-left text-body-sm text-foreground transition-colors duration-(--pm-motion-fast) ease-standard hover:border-strong hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            >
              <span className="min-w-0 break-words">{prompt}</span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-secondary transition-transform duration-(--pm-motion-fast) ease-standard group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                strokeWidth={1.75}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
