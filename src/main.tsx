import React from "react"; import ReactDOM from "react-dom/client"; import { Capacitor } from "@capacitor/core"; import App from "./App"; import "./styles.css";
if (!Capacitor.isNativePlatform() && "serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      const announce = () => { if (registration.waiting && navigator.serviceWorker.controller) window.dispatchEvent(new Event("funkshelf-update-available")); };
      announce();
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => { if (worker.state === "installed" && navigator.serviceWorker.controller) announce(); });
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload());
    } catch (error) { console.error("FunkShelf service worker registration failed", error); }
  });
}
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><App/></React.StrictMode>);