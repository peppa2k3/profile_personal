import "@fontsource-variable/manrope";
import "@fontsource/be-vietnam-pro/400.css";
import "./style.css";
import { getProfile } from "@/lib/db";
import { ArrowUpRight, Terminal } from "lucide-react";
import Link from "next/link";
import Nav from "@/components/nav";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const p = await getProfile();
  return {
    metadataBase: new URL(process.env.SITE_URL!),
    title: { default: p.name + " · " + p.role, template: "%s | " + p.name },
    description: p.bio,
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const p = await getProfile();
  return (
    <html lang="vi">
      <body>
        <header>
          <div className="wrap split">
            <Link href="/" className="brand">
              <span>
                <Terminal strokeWidth={3} size={23} />
              </span>
              {p.name.split(" ").at(-1)}
              <b>.</b>
            </Link>
            <Nav />
            <Link href="/contact" className="btn dark">
              Liên hệ <ArrowUpRight size={18} />
            </Link>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="wrap split">
          <span>
            © {new Date().getFullYear()} {p.name}
          </span>
          <div className="row">
            {p.github && <a href={p.github}>GitHub ↗</a>}
            <Link href="/admin">Quản trị</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
