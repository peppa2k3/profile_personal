"use client";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { manage, remove } from "@/app/actions";
export function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending}>{pending ? "Đang xử lý…" : children}</button>
  );
}
export function Remove({ id, tab }: { id: string; tab: string }) {
  return (
    <form
      action={remove}
      onSubmit={(e) => {
        if (!confirm("Xóa vĩnh viễn mục này?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="tab" value={tab} />
      <button className="danger">Xóa</button>
    </form>
  );
}
export function FileActions({
  id,
  listed,
  pdf,
  shared,
}: {
  id: string;
  listed: boolean;
  pdf: boolean;
  shared: boolean;
}) {
  const [url, setUrl] = useState("");
  return (
    <div>
      <form
        className="row"
        action={async (data) => {
          setUrl("");
          const result = await manage(data);
          setUrl(result?.url ?? "");
        }}
      >
        <input type="hidden" name="id" value={id} />
        <button name="op" value={listed ? "private" : "public"}>
          {listed ? "Chuyển về riêng tư" : "Công khai"}
        </button>
        {pdf && (
          <button name="op" value="cv">
            Dùng làm CV công khai
          </button>
        )}
        <button name="op" value="share">
          Tạo link 24 giờ
        </button>
        {(shared || url) && (
          <button name="op" value="revoke">
            Thu hồi link
          </button>
        )}
      </form>
      {url && (
        <label>
          Sao chép ngay, link cũ đã hết hiệu lực
          <input value={url} readOnly onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}
export function FileInput() {
  return (
    <input
      type="file"
      name="file"
      required
      onChange={(e) => {
        const input = e.currentTarget;
        input.setCustomValidity(
          (input.files?.[0]?.size ?? 0) > 10485760
            ? "Tệp vượt giới hạn 10 MB."
            : "",
        );
        input.reportValidity();
      }}
    />
  );
}
