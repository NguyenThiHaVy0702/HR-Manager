import "./App.css";
import AppLayout from "./AppLayout.jsx";
import { NotificationsProvider } from "./contexts/NotificationsContext.jsx";

function App() {
  return (
    <NotificationsProvider>
      <AppLayout />
    </NotificationsProvider>
  );
}

export default App;
