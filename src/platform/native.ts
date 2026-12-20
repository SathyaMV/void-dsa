/**
 * The only platform-specific code in the web app. Everything else is identical on
 * Windows (Electron), Android (Capacitor) and the browser.
 */
import { Capacitor } from "@capacitor/core";

export const isNativeAndroid = () => Capacitor.getPlatform() === "android";

/**
 * Register a handler for the Android hardware back button. Return true from the
 * handler when it handled the press; otherwise the app is minimised.
 * Returns an unsubscribe function. No-op outside Android.
 */
export function onBackButton(handler: () => boolean): () => void {
  if (!isNativeAndroid()) return () => {};
  let remove: (() => void) | undefined;
  import("@capacitor/app").then(({ App }) => {
    App.addListener("backButton", () => {
      if (!handler()) App.minimizeApp();
    }).then((h) => (remove = () => h.remove()));
  });
  return () => remove?.();
}
