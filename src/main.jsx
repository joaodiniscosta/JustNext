import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./style.css";
import "./entrance.css";

// Not while the page is about to be asked for again (see public/first.js).
if (!("again" in document.documentElement.dataset))
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
