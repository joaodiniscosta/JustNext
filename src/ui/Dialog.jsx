import { useEffect, useLayoutEffect, useRef } from "react";
import { stayAboveKeys } from "../lib/screen";

/** A native modal dialog that exists only while it is open. */
export default function Dialog({ onClose, className, labelledBy, children, ...rest }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const el = ref.current;
    const back = document.activeElement;
    if (!el.open) el.showModal();
    const stop = stayAboveKeys(el);
    return () => {
      stop();
      if (el.open) el.close();
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const el = ref.current;
    const cancel = (e) => {
      e.preventDefault();
      close.current();
    };
    el.addEventListener("cancel", cancel);
    return () => el.removeEventListener("cancel", cancel);
  }, []);
  return (
    <dialog ref={ref} className={className} aria-labelledby={labelledBy} {...rest}>
      {children}
    </dialog>
  );
}
