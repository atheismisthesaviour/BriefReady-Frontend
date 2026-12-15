import { AlertCircle, CheckCircle2, HelpCircle } from "lucide-react";
import type { PriorityLevel, RequirementCategory } from "@/lib/engine/types";

export function CategoryBadge({
  category,
  className = "",
}: {
  category: RequirementCategory;
  className?: string;
}) {
  if (category === "confirmed") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border border-[#B5D7C2] bg-[#E6F2EA] text-[#2B6649] ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        Confirmed
      </span>
    );
  }

  if (category === "unclear") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border border-[#E5C88B] bg-[#FBF0DA] text-[#945B14] ${className}`}
      >
        <HelpCircle className="h-3.5 w-3.5" />
        Unclear
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border border-[#E7ACA0] bg-[#FCE9E4] text-[#A44232] ${className}`}
    >
      <AlertCircle className="h-3.5 w-3.5" />
      Missing
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  if (priority === "High") {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border border-[#E7ACA0] bg-[#FCE9E4] text-[#A44232]">
        High Priority
      </span>
    );
  }
  if (priority === "Medium") {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border border-[#E5C88B] bg-[#FBF0DA] text-[#945B14]">
        Medium Priority
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border border-[#E8D8C3] bg-[#F3E8D7] text-[#5C5952]">
      Low Priority
    </span>
  );
}
