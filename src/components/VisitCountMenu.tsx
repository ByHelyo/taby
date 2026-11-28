import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TTab } from "~/type/tab.tsx";

interface VisitCountMenuProps {
  tab: TTab;
  x: number;
  y: number;
  onClose: () => void;
  onReset: (tab: TTab) => Promise<void>;
}

function VisitCountMenu({ tab, x, y, onClose, onReset }: VisitCountMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState("");

  useLayoutEffect(() => {
    const positionMenu = () => {
      const menu = menuRef.current;
      if (!menu) return;
      const { width, height } = menu.getBoundingClientRect();
      const left = `${Math.max(8, Math.min(x, window.innerWidth - width - 8))}px`;
      const top = `${Math.max(8, Math.min(y, window.innerHeight - height - 8))}px`;
      // Firefox resizes extension popups after DOM mutations, even when the
      // viewport dimensions stay the same. Avoid triggering another mutation.
      if (menu.style.left !== left) menu.style.left = left;
      if (menu.style.top !== top) menu.style.top = top;
    };
    positionMenu();
    window.addEventListener("resize", positionMenu);
    return () => window.removeEventListener("resize", positionMenu);
  }, [x, y, error]);

  useEffect(() => {
    const menu = menuRef.current;
    const previousFocus =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : menu?.closest(".taby-menu")?.querySelector<HTMLInputElement>("input");
    buttonRef.current?.focus();
    const dismissOutside = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("contextmenu", dismissOutside, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("contextmenu", dismissOutside, true);
      // Preserve the focus chosen by an outside click.
      if (
        previousFocus instanceof HTMLElement &&
        (document.activeElement === document.body ||
          menu?.contains(document.activeElement))
      ) {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  const reset = async () => {
    if (resetting) return;
    setResetting(true);
    setError("");
    try {
      await onReset(tab);
      onClose();
    } catch {
      setError("Couldn’t delete the visit count. Try again.");
      setResetting(false);
    }
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Visit count for ${tab.title}`}
      className="bg-popover text-popover-foreground border-border fixed z-50 w-[208px] rounded-md border p-1 shadow-md"
      style={{ left: x, top: y }}
      onContextMenu={(event) => event.preventDefault()}
      onWheel={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Escape" || event.key === "Tab") {
          event.preventDefault();
          onClose();
        } else if (event.key.startsWith("Arrow")) {
          event.preventDefault();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        role="menuitem"
        className="hover:bg-secondary focus:bg-secondary w-full rounded px-3 py-2 text-left text-[13px] outline-none aria-disabled:opacity-50"
        aria-disabled={resetting}
        onClick={() => void reset()}
      >
        {resetting ? "Deleting…" : "Delete"}
      </button>
      {error && (
        <p role="alert" className="px-3 py-2 text-[12px]">
          {error}
        </p>
      )}
    </div>
  );
}

export default VisitCountMenu;
