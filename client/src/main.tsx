/**
 * UI ENTRY POINT
 * Mounts the React app into <div id="root"> in client/index.html.
 */
import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);
