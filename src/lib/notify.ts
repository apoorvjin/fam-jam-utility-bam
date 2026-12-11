import { isDesktop } from "./api";

/** Show a system notification (asks permission the first time). Returns false if it could not be shown. */
export async function notify(title: string, body: string): Promise<boolean> {
  try {
    if (isDesktop) {
      const n = await import("@tauri-apps/plugin-notification");
      let ok = await n.isPermissionGranted();
      if (!ok) ok = (await n.requestPermission()) === "granted";
      if (!ok) return false;
      n.sendNotification({ title, body });
      return true;
    }
    if (typeof Notification !== "undefined") {
      if (Notification.permission === "default") await Notification.requestPermission();
      if (Notification.permission === "granted") {
        new Notification(title, { body });
        return true;
      }
    }
  } catch {
    /* fall through */
  }
  return false;
}
