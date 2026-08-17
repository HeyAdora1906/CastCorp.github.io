import { createFileRoute } from "@tanstack/react-router";
import { LanguageProvider } from "~/lib/LanguageContext";
import { Navbar } from "~/components/Navbar";
import LandingPage from "~/components/LandingPage";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <LanguageProvider>
      <Navbar />
      <LandingPage />
    </LanguageProvider>
  );
}
