import Link from "next/link";
import { verify } from "../security";
import { Submit } from "@/components/controls";
export default async function Verify({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <form className="panel narrow" action={verify}>
      <h1>Xác thực hai bước</h1>
      {error && (
        <p role="alert">
          {error === "limit"
            ? "Vui lòng thử lại sau một phút."
            : "Mã sai hoặc phiên đã hết hạn."}
        </p>
      )}
      <label>
        Mã xác thực
        <input
          name="code"
          autoComplete="one-time-code"
          required
          maxLength={64}
        />
      </label>
      <label>
        <input name="backup" type="checkbox" /> Dùng mã dự phòng
      </label>
      <div className="row">
        <Submit>Xác minh</Submit>
        <Link href="/admin/login">Đăng nhập lại</Link>
      </div>
    </form>
  );
}
