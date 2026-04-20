"use client";

import katex from "katex";
import "katex/dist/katex.min.css";

export function Latex({
  children,
  display = false,
}: {
  children: string;
  display?: boolean;
}) {
  const html = katex.renderToString(children, {
    displayMode: display,
    throwOnError: false,
  });

  return display ? (
    <div
      className="my-4 overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** Shorthand for display math */
export function BlockMath({ children }: { children: string }) {
  return <Latex display>{children}</Latex>;
}
