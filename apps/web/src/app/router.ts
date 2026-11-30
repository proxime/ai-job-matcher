import { createBrowserRouter, redirect } from "react-router";
import {
  redirectSignedInUser,
  requireUser,
} from "../features/auth/guards.ts";
import { requireProfile } from "../features/profile/guards.ts";
import { AnalyzePage } from "../pages/AnalyzePage.tsx";
import { ConfirmEmailPage } from "../pages/ConfirmEmailPage.tsx";
import { ConnectExtensionPage } from "../pages/ConnectExtensionPage.tsx";
import { ContractDetailsPage } from "../pages/ContractDetailsPage.tsx";
import { ContractsPage } from "../pages/ContractsPage.tsx";
import { DraftPage } from "../pages/DraftPage.tsx";
import { ExtensionPage } from "../pages/ExtensionPage.tsx";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage.tsx";
import { NotFoundPage } from "../pages/NotFoundPage.tsx";
import { ProfilePage } from "../pages/ProfilePage.tsx";
import { SignInPage } from "../pages/SignInPage.tsx";
import { SignUpPage } from "../pages/SignUpPage.tsx";
import { LoadingScreen } from "../ui/LoadingScreen.tsx";
import { AppLayout } from "./AppLayout.tsx";

export const router = createBrowserRouter([
  {
    HydrateFallback: LoadingScreen,
    children: [
      {
        loader: redirectSignedInUser,
        children: [
          { path: "/sign-in", Component: SignInPage },
          { path: "/sign-up", Component: SignUpPage },
          { path: "/confirm-email", Component: ConfirmEmailPage },
          { path: "/forgot-password", Component: ForgotPasswordPage },
        ],
      },
      {
        path: "/connect-extension",
        loader: requireUser,
        Component: ConnectExtensionPage,
      },
      {
        path: "/",
        loader: requireUser,
        Component: AppLayout,
        children: [
          { index: true, loader: () => redirect("/contracts") },
          {
            loader: requireProfile,
            children: [
              { path: "contracts", Component: ContractsPage },
              { path: "contracts/:contractId", Component: ContractDetailsPage },
              { path: "analyze", Component: AnalyzePage },
              { path: "analyze/drafts/:draftId", Component: DraftPage },
            ],
          },
          { path: "profile", Component: ProfilePage },
          { path: "extension", Component: ExtensionPage },
          { path: "*", Component: NotFoundPage },
        ],
      },
    ],
  },
]);
