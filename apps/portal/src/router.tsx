import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

const NAV_EVENT = "app:navigate";

export function navigate(to: string, replace = false) {
  history[replace ? "replaceState" : "pushState"](null, "", to);
  window.dispatchEvent(new Event(NAV_EVENT));
}

export function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const sync = () => setPath(location.pathname);
    window.addEventListener("popstate", sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => { window.removeEventListener("popstate", sync); window.removeEventListener(NAV_EVENT, sync); };
  }, []);
  return path;
}

export function Link({ to, children, style }: { to: string; children: ReactNode; style?: React.CSSProperties }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={onClick} style={style}>{children}</a>;
}
