import { afterEach, describe, expect, it, vi } from "vitest";
import { watchAppointments } from "@/lib/appointment-sync";

afterEach(() => vi.useRealTimers());

describe("appointment synchronization", () => {
  it("reads new patient bookings in the other session every 15 seconds", async () => {
    vi.useFakeTimers();
    const refresh = vi.fn().mockResolvedValue(undefined);
    const stop = watchAppointments(refresh, vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    expect(refresh).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("reloads when a doctor returns to their agenda", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const stop = watchAppointments(refresh, vi.fn());
    await Promise.resolve();
    window.dispatchEvent(new Event("focus"));
    expect(refresh).toHaveBeenCalledTimes(2);
    stop();
  });

  it("does not overlap slow requests and reports failed reads", async () => {
    let rejectRequest: ((reason: Error) => void) | undefined;
    const refresh = vi.fn(() => new Promise<void>((_, reject) => { rejectRequest = reject; }));
    const onError = vi.fn();
    const stop = watchAppointments(refresh, onError);
    window.dispatchEvent(new Event("focus"));
    expect(refresh).toHaveBeenCalledTimes(1);
    rejectRequest?.(new Error("offline"));
    await Promise.resolve();
    expect(onError).toHaveBeenCalledTimes(1);
    stop();
  });
});