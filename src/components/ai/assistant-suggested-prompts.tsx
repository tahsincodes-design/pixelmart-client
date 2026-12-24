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
      <p className="text-xs font-medium text-[#BA8F84]">{label}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {AI_SUGGESTED_PROMPTS.map((prompt) => (
          <li key={prompt} className="max-w-full">
            <button
              type="button"
              onClick={() => onSelect(prompt)}
              className="pm-dark-chrome group inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[#162E47]/70 px-3 py-2 text-left text-xs text-[#D7A89C] transition-[border-color,color,background-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--border-gold)] hover:bg-[#162E47] hover:text-[#E4CCA0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring motion-reduce:transform-none"
            >
              <span className="min-w-0 break-words">{prompt}</span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-[var(--accent-blush)] transition-[color,transform] duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--accent-gold)] motion-reduce:transform-none motion-reduce:transition-none"
                strokeWidth={1.75}
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
