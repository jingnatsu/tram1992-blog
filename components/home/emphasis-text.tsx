import { Fragment } from "react";

/**
 * Renders a plain string, turning `**like this**` into <strong> so data files (e.g. the
 * timeline) can mark the key points of a CV line without storing markup.
 */
export function EmphasisText({ text }: { text: string }) {
  // split() with a capture group keeps the matches at odd indexes.
  const parts = text.split(/\*\*(.+?)\*\*/g);

  return parts.map((part, i) =>
    i % 2 === 1 ? (
      // Positions are stable for a given string, so the index is a safe key.
      <strong key={`${i}-${part}`} className="text-foreground">
        {part}
      </strong>
    ) : (
      <Fragment key={`${i}-${part}`}>{part}</Fragment>
    )
  );
}
