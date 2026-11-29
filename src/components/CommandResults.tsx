import { moveDown, moveUp } from "../lib/window.ts";
import { TTab } from "../type/tab.tsx";
import VisitCountMenu from "./VisitCountMenu.tsx";
import {
  Fragment,
  RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { TGoToOptions } from "~/components/Command.tsx";
import { cn } from "~/lib/utils.ts";
import { EScroll } from "~/type/misc.ts";

interface TTabResultsProps {
  elements: RefObject<TTab[]>;
  selectedElement: RefObject<number | null>;
  setSelectedElement: (idx: number) => void;
  goTo: (tab: TTab, options: TGoToOptions) => Promise<void>;
  scroll: EScroll;
  showUrls: boolean;
  resetVisitCount?: (tab: TTab) => Promise<void>;
}

const SEARCH_INPUT_SIZE: number = 55,
  BORDER_SIZE: number = 2,
  PADDINGS_SEARCH_LIST: number = 16,
  SEARCH_ITEM_SIZE: number = 33,
  SECTION_HEADING_SIZE: number = 30,
  NAV_POPUP: number = 30;
const window_size = 600 - NAV_POPUP;
const menu_size =
  window_size - SEARCH_INPUT_SIZE - PADDINGS_SEARCH_LIST - BORDER_SIZE;
const defaultCapacity = Math.floor(menu_size / SEARCH_ITEM_SIZE);

const sectionLabels = {
  recent: "Recent tabs",
  "most-visited": "Most visited",
  open: "All open tabs",
};

function isAdditionalSection(section: TTab["section"]) {
  return section === "recent" || section === "most-visited";
}

function showsSectionHeading(
  elements: TTab[],
  index: number,
  start: number,
  hideLeadingHeading = false,
) {
  const section = elements[index].section;
  if (index === start && isAdditionalSection(section) && hideLeadingHeading)
    return false;
  return (
    section &&
    (section !== elements[index - 1]?.section ||
      (index === start && section === "open"))
  );
}

function getVisibleEnd(
  elements: TTab[],
  start: number,
  hideLeadingHeading = false,
): number {
  let height = 0;
  let end = start;
  while (end < elements.length) {
    const itemHeight =
      SEARCH_ITEM_SIZE +
      (showsSectionHeading(elements, end, start, hideLeadingHeading)
        ? SECTION_HEADING_SIZE
        : 0);
    if (height + itemHeight > menu_size) break;
    height += itemHeight;
    end++;
  }
  return end;
}

function CommandResults({
  elements,
  selectedElement,
  setSelectedElement,
  goTo,
  scroll,
  showUrls,
  resetVisitCount,
}: TTabResultsProps) {
  const [contextMenu, setContextMenu] = useState<{
    tab: TTab;
    x: number;
    y: number;
  } | null>(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  const start = useRef(0);
  const end = useRef(defaultCapacity);
  const hideLeadingHeading = useRef(false);
  const selected =
    selectedElement.current == null
      ? undefined
      : elements.current[selectedElement.current];

  if (
    selected?.section !== "open" ||
    !isAdditionalSection(elements.current[start.current]?.section) ||
    getVisibleEnd(elements.current, start.current) === elements.current.length
  ) {
    hideLeadingHeading.current = false;
  }

  // Keep the open-tabs label visible and let earlier section headings scroll off.
  end.current = getVisibleEnd(
    elements.current,
    start.current,
    hideLeadingHeading.current,
  );

  // Searches and closing a tab can move the selection outside the old page.
  if (
    selectedElement.current != null &&
    (selectedElement.current < start.current ||
      selectedElement.current >= end.current)
  ) {
    start.current = Math.max(0, selectedElement.current - defaultCapacity + 1);
    hideLeadingHeading.current = false;
    end.current = getVisibleEnd(elements.current, start.current);
    while (
      selectedElement.current >= end.current &&
      start.current < selectedElement.current
    ) {
      start.current++;
      end.current = getVisibleEnd(elements.current, start.current);
    }
  }

  // At the end, include earlier rows when they fit without hiding the last row.
  if (end.current === elements.current.length) {
    while (start.current > 0) {
      const previousStart = start.current - 1;
      let hideHeading = false;
      let previousEnd = getVisibleEnd(elements.current, previousStart);
      // A row from an earlier section can fit after its heading scrolls offscreen.
      if (
        previousEnd !== end.current &&
        selected?.section === "open" &&
        isAdditionalSection(elements.current[previousStart].section)
      ) {
        hideHeading = true;
        previousEnd = getVisibleEnd(elements.current, previousStart, true);
      }
      if (previousEnd !== end.current) break;
      start.current = previousStart;
      hideLeadingHeading.current = hideHeading;
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          if (selectedElement.current != null) {
            e.preventDefault();
            moveUp(
              selectedElement.current,
              elements.current.length,
              defaultCapacity,
              start,
              end,
              setSelectedElement,
            );
          }
          break;
        case "ArrowDown":
          if (selectedElement.current != null) {
            e.preventDefault();
            moveDown(
              selectedElement.current,
              elements.current.length,
              defaultCapacity,
              start,
              end,
              setSelectedElement,
            );
          }
          break;
      }
    };

    const handleOnWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (selectedElement.current != null) {
        if (
          (scroll === EScroll.Default && e.deltaY < 0) ||
          (scroll === EScroll.Reversed && e.deltaY > 0)
        ) {
          moveUp(
            selectedElement.current,
            elements.current.length,
            defaultCapacity,
            start,
            end,
            setSelectedElement,
          );
        } else {
          moveDown(
            selectedElement.current,
            elements.current.length,
            defaultCapacity,
            start,
            end,
            setSelectedElement,
          );
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("wheel", handleOnWheel, { passive: false });
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("wheel", handleOnWheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOnClick = async (idx: number, ctrlKey: boolean) => {
    if (selectedElement.current !== null && selectedElement.current === idx) {
      await goTo(elements.current[selectedElement.current], {
        newTab: ctrlKey,
      });
    } else {
      setSelectedElement(idx);
    }
  };

  return (
    <>
      {elements.current.length > 0 && (
        <ul className="taby-searchList border-input/50 m-0 flex h-full list-none flex-col overflow-scroll border-0 border-t-2 border-solid p-[8px]">
          {elements.current.slice(start.current, end.current).map((element) => (
            <Fragment key={element.idx}>
              {showsSectionHeading(
                elements.current,
                element.idx,
                start.current,
                hideLeadingHeading.current,
              ) && (
                <li className="text-muted-foreground px-[6px] py-[6px] font-sans text-[12px] leading-[18px] font-semibold">
                  {element.section && sectionLabels[element.section]}
                </li>
              )}
              <li
                className={cn(
                  "flex items-center gap-[16px] overflow-x-clip rounded p-[6px] whitespace-nowrap select-none",
                  selectedElement.current !== null &&
                    element.idx === selectedElement.current &&
                    "bg-secondary",
                )}
                onClick={(e) => handleOnClick(element.idx, e.ctrlKey)}
                onContextMenu={(event) => {
                  if (element.visitCount == null || !resetVisitCount) return;
                  event.preventDefault();
                  setContextMenu({
                    tab: element,
                    x: event.clientX,
                    y: event.clientY,
                  });
                }}
              >
                {element.key != null && (
                  <span
                    className={cn(
                      "text-foreground flex w-[20px] shrink-0 items-center justify-end font-sans text-[14px] leading-[21px] font-bold",
                      element.idx === selectedElement.current &&
                        "text-secondary-foreground",
                    )}
                  >
                    {element.key}
                  </span>
                )}
                {element.favIconUrl != null && element.favIconUrl !== "" ? (
                  <img
                    src={element.favIconUrl}
                    className="m-0 flex h-[18px] w-[18px] items-center"
                    alt=""
                  />
                ) : (
                  <div className="h-[18px] w-[18px] shrink-0" />
                )}
                <span className="flex min-w-0 flex-1 items-center gap-[8px]">
                  <span
                    className={cn(
                      "text-foreground min-w-0 truncate font-sans text-[14px] leading-[21px] font-normal",
                      element.idx === selectedElement.current &&
                        "text-secondary-foreground",
                    )}
                    title={element.title}
                  >
                    {element.title}
                  </span>
                  {showUrls && element.url && (
                    <span
                      className="text-muted-foreground max-w-[45%] shrink-0 truncate font-sans text-[12px] leading-[21px]"
                      title={element.url}
                    >
                      {element.url
                        .replace(/^https:\/\//i, "")
                        .replace(/^(https?:\/\/)?www\./i, "$1")
                        .replace(/\/$/, "")}
                    </span>
                  )}
                </span>
                {element.visitCount != null && (
                  <span
                    className="text-muted-foreground shrink-0 font-sans text-[12px] leading-[21px]"
                    title="Times this page was opened"
                  >
                    {element.visitCount}{" "}
                    {element.visitCount === 1 ? "open" : "opens"}
                  </span>
                )}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
      {contextMenu && resetVisitCount && (
        <VisitCountMenu
          key={contextMenu.tab.url}
          {...contextMenu}
          onClose={closeContextMenu}
          onReset={resetVisitCount}
        />
      )}
    </>
  );
}

export default CommandResults;
