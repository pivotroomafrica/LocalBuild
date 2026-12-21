import Link from "next/link";
import { ThemeSwitch } from "@/components/theme/ThemeSwitch";
import { SiteLogo } from "@/components/site/SiteChrome";
import { InstallAppButton } from "@/components/pwa/InstallAppButton";

/** Public footer (website design). "Gift a session" is left out on purpose:
 * that feature doesn't exist. Payouts are explained in the expert terms. */
export function SiteFooter() {
  return (
    <footer className="pr-foot ink">
      <div className="wrap in">
        <div className="top">
          <div className="brand">
            <SiteLogo tone="white" label="Pivotroom.Africa" />
            <span>Tell us what your business needs. We keep finding the right companies and experts.</span>
            <InstallAppButton className="on-ink" />
            <ThemeSwitch className="on-ink" />
          </div>
          <div className="cols">
            <div className="col">
              <span>Companies</span>
              <Link href="/#how">How it works</Link>
              <Link href="/how-we-help/ai-search">AI search</Link>
              <Link href="/#opportunities">Weekly opportunities</Link>
              <Link href="/#pricing">Plans</Link>
              <Link href="/guides">Growth guides</Link>
              <Link href="/help">Help and FAQ</Link>
            </div>
            <div className="col">
              <span>Experts</span>
              <Link href="/#experts">Book an expert</Link>
              <Link href="/become-an-expert">Become an expert</Link>
              <Link href="/expert-terms">Expert terms</Link>
              <Link href="/expert-terms#payouts">Payouts</Link>
            </div>
            <div className="col">
              <span>Company</span>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/privacy">Privacy</Link>
            </div>
          </div>
        </div>
        <div className="base">
          <span>© {new Date().getFullYear()} Pivotroom · Modern Ethiopia Marketing PLC · Addis Ababa</span>
        </div>
      </div>
    </footer>
  );
}
