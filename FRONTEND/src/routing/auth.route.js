import { createRoute, redirect } from "@tanstack/react-router";
import { rootRoute } from "./routeTree";
import AuthPage from "../pages/AuthPage";
import { getSession } from "../api/user.api";
import { login } from "../store/slice/authSlice";

export const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth",
  component: AuthPage,
  beforeLoad: async ({ context }) => {
    const { store } = context;
    if (store.getState().auth.isAuthenticated) {
      throw redirect({ to: "/dashboard" });
    }
    try {
      const session = await getSession();
      if (session?.authenticated && session?.user) {
        store.dispatch(login(session.user));
        throw redirect({ to: "/dashboard" });
      }
    } catch (err) {
      if (err?.isRedirect) throw err;
    }
  },
});
