import { createRoot } from "react-dom/client";
import App from "./App";
import "./style.css";
import { registerCalculator } from './webmcp';

createRoot(document.getElementById("root")!).render(<App />);
void registerCalculator().catch(() => {
  // WebMCP support varies across browser versions.
});
