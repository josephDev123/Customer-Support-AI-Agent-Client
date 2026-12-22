import { createBrowserRouter } from "react-router"
import App from "./App"
import VerifyMailPage from "./features/verify-mail/page"

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
  },

  {
    path: "verify-email",
    element: <VerifyMailPage />,
  },
])
