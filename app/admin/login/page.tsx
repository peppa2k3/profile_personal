import { login } from "@/app/actions";
import { Submit } from "@/components/controls";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <form className="panel narrow" action={login}>
      <h1>Đăng nhập quản trị</h1>
      {error && (
        <p role="alert">
          {error === "limit"
            ? "Thử lại sau một phút."
            : "Email hoặc mật khẩu chưa đúng."}
        </p>
      )}
      <label>
        Email
        <input type="email" autoComplete="username" name="email" required />
      </label>
      <label>
        Mật khẩu
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      <Submit>Đăng nhập</Submit>
    </form>
  );
}
