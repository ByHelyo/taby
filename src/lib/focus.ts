export function focusPopupInput(input: HTMLInputElement): () => void {
  const document = input.ownerDocument;
  const popupWindow = document.defaultView;
  if (!popupWindow) return () => {};

  let frame: number | undefined;
  const focusInput = () => {
    const active = document.activeElement;
    if (
      document.visibilityState === "visible" &&
      (active === document.body ||
        active === document.documentElement ||
        active === input)
    ) {
      input.focus({ preventScroll: true });
    }
  };
  const scheduleFocus = () => {
    if (frame !== undefined) popupWindow.cancelAnimationFrame(frame);
    // Firefox can prepare the popup before it is shown and reset focus when
    // its browser frame becomes active. Retry after that frame is displayed.
    frame = popupWindow.requestAnimationFrame(focusInput);
  };

  focusInput();
  scheduleFocus();
  popupWindow.addEventListener("focus", scheduleFocus);
  popupWindow.addEventListener("pageshow", scheduleFocus);
  document.addEventListener("visibilitychange", scheduleFocus);

  return () => {
    if (frame !== undefined) popupWindow.cancelAnimationFrame(frame);
    popupWindow.removeEventListener("focus", scheduleFocus);
    popupWindow.removeEventListener("pageshow", scheduleFocus);
    document.removeEventListener("visibilitychange", scheduleFocus);
  };
}
