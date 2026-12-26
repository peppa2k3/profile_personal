"use client";
import { useState } from "react";
import Image from "next/image";
import { Submit } from "./controls";
import { disable, enroll, confirmEnrollment } from "@/app/admin/security";
export default function Security({ enabled }: { enabled: boolean }) {
  const [setup, setSetup] = useState<Awaited<ReturnType<typeof enroll>>>(null);
  const [error, setError] = useState("");
  return (
    <section className="panel">
      <h2>Xác thực hai bước</h2>
      <p>
        {enabled
          ? "Đang bật. Nhập mật khẩu để tắt xác thực bằng ứng dụng."
          : "Thêm một bước xác nhận bằng ứng dụng Authenticator khi đăng nhập."}
      </p>
      {error && <p role="alert">{error}</p>}
      {!setup ? (
        <form
          action={
            enabled
              ? disable
              : async (data) => {
                  const result = await enroll(data);
                  setSetup(result);
                  setError(
                    result
                      ? ""
                      : "Kiểm tra mật khẩu hoặc thử lại sau một phút.",
                  );
                }
          }
        >
          <label>
            Mật khẩu hiện tại
            <input
              name="password"
              required
              type="password"
              autoComplete="current-password"
            />
          </label>
          <Submit>
            {enabled ? "Tắt xác thực hai bước" : "Thiết lập xác thực"}
          </Submit>
        </form>
      ) : (
        <form
          action={async (data) => {
            if (!(await confirmEnrollment(data)))
              setError("Mã không đúng hoặc đã thử quá nhiều lần.");
          }}
        >
          <p>1. Quét mã QR hoặc nhập khóa này trong ứng dụng Authenticator.</p>
          <Image
            src={setup.qr}
            unoptimized
            alt="QR thiết lập xác thực"
            width={240}
            height={240}
          />
          <code className="key">{setup.secret}</code>
          <p>2. Lưu các mã dự phòng ở nơi riêng tư. Mỗi mã chỉ dùng một lần.</p>
          <div className="codes">
            {setup.codes.map((code) => (
              <code key={code}>{code}</code>
            ))}
          </div>
          <label>
            3. Mã xác nhận
            <input
              autoComplete="one-time-code"
              name="code"
              required
              pattern="[0-9]{6}"
              inputMode="numeric"
            />
          </label>
          <Submit>Xác nhận bật</Submit>
        </form>
      )}
    </section>
  );
}
