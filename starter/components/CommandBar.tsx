"use client";

import { useEffect, useRef, useState } from "react";

export default function CommandBar({
  command,
  label,
}: {
  command: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
    } catch {
      // Clipboard can be denied (permissions, insecure origin). Select the
      // text instead so the user can still copy it by hand.
      const el = document.getElementById(`cmd-${label}`);
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      return;
    }
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <div className={`command${copied ? " command--copied" : ""}`}>
      <span className="command-prompt" aria-hidden="true">
        $
      </span>
      <code id={`cmd-${label}`} className="command-text">
        {command}
      </code>
      <button
        type="button"
        className="command-copy"
        onClick={copy}
        aria-live="polite"
        aria-label={`Copy install command: ${command}`}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
