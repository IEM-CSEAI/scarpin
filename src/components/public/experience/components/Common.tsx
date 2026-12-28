"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  branding,
  chapters,
  navigation,
} from "@/components/public/experience/config/event";
export function Wordmark({ priority = false }: { priority?: boolean }) {
  return (
    <>
      <img
        src="/innofusion/experience/typography/innofusion.webp"
        width={866}
        height={288}
        alt="InnoFusion 4.0"
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        onError={(e) => {
          e.currentTarget.hidden = true;
        }}
      />
      <span>InnoFusion 4.0</span>
    </>
  );
}
export function Logo({ name }: { name: keyof typeof branding }) {
  if (!branding[name]) return null;
  return (
    <img
      className="brand"
      width="116"
      height="54"
      alt={`${name} logo`}
      src={branding[name]}
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden";
      }}
    />
  );
}
const sizes = {
  hall: [1560, 408],
  tracks: [1560, 397],
  timeline: [1560, 406],
  rewards: [1465, 448],
  map: [1560, 389],
  faq: [1560, 425],
  archives: [1560, 127],
};
export function Title({
  name,
  label,
  intro,
}: {
  name: keyof typeof chapters;
  label?: string;
  intro?: string;
}) {
  return (
    <div className="heading">
      {label && <p className="kicker">{label}</p>}
      <h2>
        <img
          loading="lazy"
          width={sizes[name][0]}
          height={sizes[name][1]}
          src={`/innofusion/experience/typography/${name}.webp`}
          alt={chapters[name]}
        />
      </h2>
      {intro && <p>{intro}</p>}
    </div>
  );
}
export function Register() {
  return (
    <a href="#registration" className="button gold">
      Register <b aria-hidden="true">↗</b>
    </a>
  );
}

export function Registration() {
  return (
    <section
      className="chapter registration-panel"
      id="registration"
      aria-labelledby="registration-title"
    >
      <h2 id="registration-title">Registration</h2>
      <p>Create an account to start or join a team for InnoFusion 4.0.</p>
      <div className="registration-actions">
        <Link href="/sign-up" className="button gold">
          Create an account
        </Link>
        <Link href="/sign-in" className="button">
          Sign in
        </Link>
        <Link href="/domains" className="button">
          Browse challenges
        </Link>
      </div>
    </section>
  );
}

export function Modal({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <dialog id={id} aria-label={title} closedby="any">
      <article>
        <form method="dialog">
          <button type="submit" aria-label="Close">
            ×
          </button>
        </form>
        <h3>{title}</h3>
        {children}
      </article>
    </dialog>
  );
}
export function Navigation() {
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const links = navigation.map(([name, id]) => (
    <a key={id} href={`#${id}`} onClick={() => menu.current?.close()}>
      {name}
    </a>
  ));
  return (
    <>
      <a className="skip" href="#about">
        Skip animation
      </a>
      <header className="site-header">
        <a href="#home" aria-label="InnoFusion 4.0 home">
          <Logo name="event" />
        </a>
        <nav aria-label="Primary">{links}</nav>
        <div className="event-account">
          <Link className="header-sign-in" href="/sign-in">
            Sign in
          </Link>
          <Register />
        </div>
        <button
          type="button"
          className="menu"
          aria-haspopup="dialog"
          aria-controls="menu"
          aria-expanded={expanded}
          onClick={() => {
            menu.current?.showModal();
            setExpanded(true);
          }}
        >
          Menu <span>☰</span>
        </button>
      </header>
      <dialog
        closedby="any"
        ref={menu}
        onClose={() => setExpanded(false)}
        id="menu"
        aria-label="Navigation"
      >
        <article>
          <form method="dialog">
            <button type="submit" aria-label="Close menu">
              ×
            </button>
          </form>
          <nav aria-label="Mobile">{links}</nav>
          <nav aria-label="Account">
            <Link href="/sign-in" onClick={() => menu.current?.close()}>
              Sign in
            </Link>
            <Link href="/domains" onClick={() => menu.current?.close()}>
              Challenges
            </Link>
          </nav>
          <Link
            href="#registration"
            className="button gold"
            onClick={() => menu.current?.close()}
          >
            Register
          </Link>
        </article>
      </dialog>
    </>
  );
}
