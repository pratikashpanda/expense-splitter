import { createBrowserRouter } from "react-router";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SetupPage } from "./pages/SetupPage";

export const router = createBrowserRouter([
  { path: "/", element: <SetupPage /> },
  { path: "*", element: <NotFoundPage /> },
]);
