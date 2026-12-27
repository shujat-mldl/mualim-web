import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { DIRECT_POOL_SCHOOL_CODE } from '@/types/commercial';
import './commercial.css';

const DIRECT_SIGNUP_HREF = `/login?mode=signup&school=${DIRECT_POOL_SCHOOL_CODE}`;

export default function PublicCommercialLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="public-shell">
      <header className="public-shell-header">
        <div className="public-shell-header-inner">
          <Link
            href="/try"
            className="public-shell-brand"
            aria-label="SpeakUp by Mualim public studio home"
          >
            <BrandLogo variant="lockup" size={34} surface="light" priority />
          </Link>

          <nav
            className="public-shell-nav"
            aria-label="Public studio navigation"
          >
            <Link href="/try" className="public-shell-nav-link">
              3-Minute Interactive Demo
            </Link>
            <Link href="/pricing" className="public-shell-nav-link">
              Plans &amp; Campus Licensing
            </Link>
          </nav>

          <div className="public-shell-actions">
            <Link href="/login" className="public-shell-cta-ghost">
              Sign In
            </Link>
            <Link
              href={DIRECT_SIGNUP_HREF}
              className="public-shell-cta-primary"
            >
              <span>Start Free Account</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="public-shell-main">{children}</main>

      <footer className="public-shell-footer">
        <div className="public-shell-footer-inner">
          <span>
            Built for School Computer Labs, Medical Colleges, Universities &amp;
            Independent Learners
          </span>
          <div className="public-shell-footer-links">
            <Link href="/try">3-Min Demo</Link>
            <Link href="/pricing">Exam Passes &amp; Campus Seats</Link>
            <Link href="/login">Student &amp; Teacher Portal</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
