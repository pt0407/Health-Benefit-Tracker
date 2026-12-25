import { Link, useLocation } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";

export default function Layout({ children }) {
  // Only the landing page is translated, so the language link appears only there.
  const { pathname, search } = useLocation();
  const home = pathname === "/";
  const es = home && new URLSearchParams(search).get("lang") === "es";
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-white focus:px-4 focus:py-3 focus:font-bold"
      >
        Skip to main content
      </a>
      <div className="border-b border-divider bg-surface-alt text-sm print:hidden">
        <div className={`${home ? "px-4 sm:px-8" : "container-page"} flex justify-between gap-4 py-1.5 text-ink`}>
          <p lang={es ? "es" : "en"}>
            {es
              ? "Civis es un proyecto estudiantil independiente. No es un sitio web del gobierno."
              : "Civis is an independent student project. It is not a government website."}
          </p>
          {home && (
            <Link to={es ? "/" : "/?lang=es"} lang={es ? "en" : "es"} className="shrink-0">{es ? "English" : "Español"}</Link>
          )}
        </div>
      </div>
      <div className="relative z-30"><Header overSky={home} /></div>
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <Footer lang={es ? "es" : "en"} />
    </div>
  );
}
