import { contact } from "@/app/actions";
import { Submit } from "@/components/controls";
export const metadata = { title: "Liên hệ" };
export default async function Contact({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return (
    <form className="panel narrow" action={contact}>
      <h1>Liên hệ</h1>
      {status && (
        <p role="status">
          {status === "sent"
            ? "Đã gửi tin nhắn. Cảm ơn bạn!"
            : status === "limit"
              ? "Vui lòng thử lại sau một phút."
              : "Kiểm tra lại nội dung."}
        </p>
      )}
      <label>
        Tên của bạn
        <input name="name" maxLength={80} required />
      </label>
      <label>
        Email
        <input name="email" maxLength={254} type="email" required />
      </label>
      <label>
        Tin nhắn
        <textarea name="body" rows={6} maxLength={3000} required />
      </label>
      <input name="website" hidden tabIndex={-1} autoComplete="off" />
      <Submit>Gửi tin nhắn</Submit>
    </form>
  );
}
