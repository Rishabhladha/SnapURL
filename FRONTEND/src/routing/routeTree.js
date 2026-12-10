import { createRootRoute } from "@tanstack/react-router";
import { homePageRoute } from "./homepage";
import { authRoute } from "./auth.route";
import { dasboardRoute } from "./dashboard";
import { profileRoute } from "./profile";
import RootLayout from "../RootLayout";
import NotFoundPage from "../pages/NotFoundPage";

export const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

export const routeTree = rootRoute.addChildren([
  homePageRoute,
  authRoute,
  dasboardRoute,
  profileRoute,
]);
