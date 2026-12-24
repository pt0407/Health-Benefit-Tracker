import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { CivisLogo } from "../brand/CivisLogo.jsx";
import Icon from "../shared/Icon.jsx";

const NAV = [
  { to: "/matches", label: "Your matches" },
  { to: "/documents", label: "Documents" },
  { to: "/ask", label: "Ask Civis" },
  { to: "/tracker", label: "Tracker" },
];

// On the landing page the header sits on the sky in white; elsewhere it is navy on near-white.
// Closes a disclosure on Escape (returning focus to its button) and on a click outside.
function useDisclosure() {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onClick = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);
  return { open, setOpen, root, button };
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const d = useDisclosure();
  return (
    <div ref={d.root} className="relative">
      <button
        ref={d.button}
        type="button"
        aria-expanded={d.open}
        aria-controls="account-menu"
        onClick={() => d.setOpen((o) => !o)}
        aria-label={`Account menu for ${user.email}`}
        className="flex min-h-11 items-center gap-1.5 rounded-full border border-current px-4 font-semibold sm:max-w-xs"
      >
        <span className="truncate max-sm:hidden">{user.email}</span>
        <span className="sm:hidden">Account</span>
        <Icon name="chevronDown" className="h-4 w-4" />
      </button>
      {d.open && (
        <ul id="account-menu" className="absolute right-0 z-40 mt-1 w-56 overflow-hidden rounded-lg border border-divider bg-white py-1 text-ink">
          <li>
            <Link to="/tracker" onClick={() => d.setOpen(false)} className="block px-4 py-3 text-ink hover:bg-primary-lighter">Your tracker</Link>
          </li>
          <li>
            <Link to="/quiz" onClick={() => d.setOpen(false)} className="block px-4 py-3 text-ink hover:bg-primary-lighter">Edit your answers</Link>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                d.setOpen(false);
                signOut();
                navigate("/");
              }}
              className="block w-full px-4 py-3 text-left font-semibold text-ink hover:bg-primary-lighter"
            >
              Sign out
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

export default function Header({ overSky = false }) {
  const { user } = useAuth();
  const menu = useDisclosure();
  const { pathname } = useLocation();
  useEffect(() => menu.setOpen(false), [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const tone = overSky ? "text-canvas hover:text-canvas" : "text-ink hover:text-ink";
  const link = "block py-3 md:text-[0.9375rem] text-inherit no-underline hover:text-inherit hover:underline aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8";
  const open = menu.open ? "block" : "hidden";

  return (
    <header className={`${overSky ? "absolute inset-x-0 top-0" : "relative border-b border-divider bg-canvas"} ${tone} print:hidden`}>
      <div ref={menu.root} className={`flex items-center gap-3 py-4 ${overSky ? "px-4 sm:px-8" : "container-page"}`}>
        <Link to="/" aria-label="Civis home" className={`no-underline ${tone}`}>
          <CivisLogo />
        </Link>
        <nav
          aria-label="Main"
          id="main-nav"
          className={`${open} max-md:absolute max-md:inset-x-4 max-md:top-full max-md:rounded-lg max-md:bg-canvas max-md:px-5 max-md:py-2 max-md:text-ink max-md:shadow-lg md:ml-10 lg:ml-20 md:block`}
        >
          <ul className="md:flex md:gap-7">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} className={link}>{n.label}</NavLink>
              </li>
            ))}
            {!user && (
              <li className="sm:hidden"><NavLink to="/signin" className={link}>Sign in</NavLink></li>
            )}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          {user ? (
            <AccountMenu />
          ) : (
            <Link to="/signin" className={`px-2 py-2 no-underline md:text-[0.9375rem] hover:underline max-sm:hidden ${tone}`}>Sign in</Link>
          )}
          <Link to="/quiz" className="btn btn-primary max-sm:px-4 md:text-[0.9375rem]">Check benefits</Link>
          <button
            ref={menu.button}
            type="button"
            aria-expanded={menu.open}
            aria-controls="main-nav"
            onClick={() => menu.setOpen((o) => !o)}
            className="flex min-h-11 items-center gap-1.5 px-1 font-medium md:hidden"
          >
            <Icon name="menu" className="h-5 w-5" />
            <span className="max-sm:sr-only">Menu</span>
          </button>
        </div>
      </div>
    </header>
  );
}
