import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import store from "./store/store.js";
import "./index.css";
import App from "./App.jsx";
import { AppPreferencesProvider } from "./contexts/AppPreferencesContext.jsx";
import { ToastProvider } from "./contexts/ToastContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <ToastProvider>
        <AppPreferencesProvider>
          <App />
        </AppPreferencesProvider>
      </ToastProvider>
    </Provider>
  </StrictMode>,
);
