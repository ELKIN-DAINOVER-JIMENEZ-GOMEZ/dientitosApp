/** Refresh signed-in appointment data across independent browser sessions. */
export function watchAppointments(refresh: () => Promise<void>, onError: () => void): () => void {
  let stopped = false;
  let pending = false;
  const reload = async () => {
    if (stopped || pending || document.visibilityState === "hidden") return;
    pending = true;
    try {
      await refresh();
    } catch {
      if (!stopped) onError();
    } finally {
      pending = false;
    }
  };
  const onFocus = () => { void reload(); };
  const timer = window.setInterval(onFocus, 15_000);
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onFocus);
  onFocus();
  return () => {
    stopped = true;
    window.clearInterval(timer);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onFocus);
  };
}