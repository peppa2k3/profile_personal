import Link from "next/link";
export default function Missing() {
  return (
    <section>
      <h1>Không tìm thấy trang</h1>
      <Link href="/">← Về trang chủ</Link>
    </section>
  );
}
