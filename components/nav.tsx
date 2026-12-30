"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
export default function Nav() {
  const path = usePathname();
  return (
    <nav>
      {Object.entries({
        "/": "Trang chủ",
        "/projects": "Dự án",
        "/skills": "Kỹ năng",
        "/certificates": "Chứng chỉ",
        "/about": "Giới thiệu",
        "/blog": "Bài viết",
        "/files": "Kho tệp",
      }).map(([href, title]) => (
        <Link
          key={href}
          aria-current={
            path === href || path.startsWith(href + "/") ? "page" : undefined
          }
          href={href}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}
