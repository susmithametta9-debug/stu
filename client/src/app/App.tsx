/**
 * APP ROOT
 * ========
 * Wraps every page in the shared providers, then picks a page by URL.
 * The list of pages lives in ./routes.tsx; the sidebar reads the same list.
 */
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DialogsProvider } from "@/components/common/Dialogs";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import AppShell from "@/components/layout/AppShell";
import { queryClient } from "@/lib/queries";
import { QueryClientProvider } from "@tanstack/react-query";
import { Route, Switch } from "wouter";
import { ROUTES } from "./routes";
import { ThemeProvider } from "./ThemeContext";

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <TooltipProvider>
            <DialogsProvider>
            <Toaster position="bottom-right" />
            <AppShell>
              <Switch>
                {ROUTES.map(route => (
                  <Route key={route.path} path={route.path} component={route.page} />
                ))}
                <Route>
                  <p className="p-8 text-muted-foreground">Page not found.</p>
                </Route>
              </Switch>
            </AppShell>
            </DialogsProvider>
          </TooltipProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
