import CommandResults from "./CommandResults.tsx";
import { ChangeEvent, useEffect, useRef } from "react";
import browser from "webextension-polyfill";
import useRefState from "~/hook/useRefState.ts";
import { focusPopupInput } from "~/lib/focus.ts";
import { EMessageFromScriptType, TMessageFromScript } from "~/type/message.ts";
import { EScroll } from "~/type/misc.ts";
import { TTab } from "~/type/tab.tsx";

interface TCommandProps {
  placeholder: string;
  scroll: EScroll;
  showUrls: boolean;
  searchFunction: (query: string) => Promise<TTab[]>;
  messageType: EMessageFromScriptType;
  closeTabs?: boolean;
}

export interface TGoToOptions {
  newTab: boolean;
}

function Command({
  placeholder,
  scroll,
  showUrls,
  searchFunction,
  messageType,
  closeTabs = false,
}: TCommandProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const queryRef = useRef("");

  const [selectedElement, setSelectedElement] = useRefState<number | null>(0);
  const [elements, setElements] = useRefState<TTab[]>([]);
  const debounceTimerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    void refreshElements(0);
    const stopFocusingInput = inputRef.current
      ? focusPopupInput(inputRef.current)
      : undefined;
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      clearTimeout(debounceTimerRef.current);
      stopFocusingInput?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleKeyDown = async (e: KeyboardEvent) => {
    switch (e.key) {
      case "Enter":
        if (
          selectedElement.current != null &&
          elements.current[selectedElement.current]
        ) {
          e.preventDefault();
          await goTo(elements.current[selectedElement.current], {
            newTab: e.ctrlKey,
          });
        }
        break;
      case "Escape":
        e.preventDefault();
        window.close();
        break;
      case "Delete":
        if (closeTabs && selectedElement.current != null) {
          e.preventDefault();
          await closeSelectedTab();
        }
        break;
    }
  };

  const handleOnChange = (e: ChangeEvent<HTMLInputElement>) => {
    clearTimeout(debounceTimerRef.current);
    queryRef.current = e.target.value;

    debounceTimerRef.current = setTimeout(async () => {
      await refreshElements(0);
    }, 150);
  };

  const refreshElements = async (selectedIdx: number | null) => {
    const matched = await searchFunction(queryRef.current);
    setElements(matched);

    if (matched.length === 0 || selectedIdx === null) {
      setSelectedElement(null);
    } else {
      setSelectedElement(Math.min(selectedIdx, matched.length - 1));
    }
  };

  const goTo = async (tab: TTab, options: TGoToOptions) => {
    const message: TMessageFromScript = {
      type: messageType,
      element: tab,
      newTab: options.newTab,
    };

    await browser.runtime.sendMessage(message);

    window.close();
  };

  const closeSelectedTab = async () => {
    if (selectedElement.current === null) {
      return;
    }

    const selectedIdx = selectedElement.current;
    const tab = elements.current[selectedIdx];

    if (!tab) {
      return;
    }

    const message: TMessageFromScript = {
      type: EMessageFromScriptType.REQUEST_CLOSE_TAB,
      element: tab,
    };

    await browser.runtime.sendMessage(message);
    await refreshElements(selectedIdx);
  };

  const resetVisitCount = async (tab: TTab) => {
    const message: TMessageFromScript = {
      type: EMessageFromScriptType.REQUEST_RESET_TAB_VISIT_COUNT,
      element: tab,
    };
    await browser.runtime.sendMessage(message);
    await refreshElements(selectedElement.current);
  };

  return (
    <div
      ref={menuRef}
      className="taby-menu bg-background text-foreground ring-input flex flex-col antialiased ring-1"
    >
      <div className="flex items-center justify-between gap-[16px] p-[14px]">
        <input
          className="bg-background text-foreground placeholder-muted-foreground m-0 flex w-full border-0 p-0 text-left font-sans text-[18px] leading-[27px] font-normal shadow-none outline-hidden focus:outline-none"
          placeholder={placeholder}
          ref={inputRef}
          onChange={handleOnChange}
        />
        <span className="text-muted-foreground shrink-0 font-sans text-[16px] leading-[21px] font-normal">
          {closeTabs
            ? new Set(
                elements.current.map((tab) =>
                  tab.id == null ? `page:${tab.url}` : `tab:${tab.id}`,
                ),
              ).size
            : elements.current.length}
        </span>
      </div>
      <CommandResults
        elements={elements}
        setSelectedElement={setSelectedElement}
        selectedElement={selectedElement}
        goTo={goTo}
        scroll={scroll}
        showUrls={showUrls}
        resetVisitCount={closeTabs ? resetVisitCount : undefined}
      />
    </div>
  );
}

export default Command;
