"use client";

import type { LibrarySort } from "@/lib/librarySort";

const OPTIONS: { value: LibrarySort; label: string }[] = [
  { value: "added", label: "Latest" },
  { value: "name", label: "Name" },
];

// Two-way "Latest added / Name" switch for a Library section.
export default function SortToggle({
  label,
  sort,
  onChange,
}: {
  label: string;
  sort: LibrarySort;
  onChange: (sort: LibrarySort) => void;
}) {
  return (
    <div
      role="group"
      aria-label={`Sort ${label}`}
      className="hard-shadow-sm ml-auto flex shrink-0 overflow-hidden rounded-[10px] border-[3px] border-ink"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={sort === option.value}
          aria-label={option.value === "added" ? "Latest added" : "Name"}
          onClick={() => onChange(option.value)}
          className={`border-r-[3px] border-ink px-2.5 py-2 text-[10px] font-bold uppercase tracking-wide transition-colors last:border-r-0 ${
            sort === option.value ? "bg-acid text-ink" : "bg-paper text-ink-soft"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
