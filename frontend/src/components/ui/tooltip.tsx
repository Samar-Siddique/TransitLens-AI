import { useState } from "react";
import type { ReactNode } from "react";

interface TooltipProps {
  content: string;
  children: ReactNode;
}

export function Tooltip({
  content,
  children,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      className="app-tooltip"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onClickCapture={() => setVisible(false)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) {
          setVisible(true);
        }
      }}
      onBlur={() => setVisible(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setVisible(false);
        }
      }}
    >
      {children}

      {visible && (
        <span
          className="app-tooltip-content"
          role="tooltip"
        >
          {content}
        </span>
      )}
    </div>
  );
}