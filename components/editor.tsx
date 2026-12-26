"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { Bold, Italic, Link2, List, Heading2, CodeXml } from "lucide-react";
import { saveEntry } from "@/app/actions";
import { autosave, discard, readRevision } from "@/app/admin/editor-actions";
import type { Draft } from "@/lib/content";
import type { Photo } from "@/lib/media";
import PhotoSelect from "./photo-select";
import { Submit } from "./controls";
const Preview = dynamic(() => import("./markdown"), {
  loading: () => <p>Đang tải bản xem trước…</p>,
});
type Props = {
  id: string;
  revision: number;
  initial: Draft;
  images: Photo[];
  copy?: Draft;
  history: { revision: number; label: string }[];
};

export default function Editor({
  id,
  revision,
  initial,
  images,
  copy,
  history,
}: Props) {
  const [seed, setSeed] = useState(initial);
  const [working, setWorking] = useState(copy);
  const [status, setStatus] = useState("");
  const [body, setBody] = useState(seed.body);
  const [format, setFormat] = useState(seed.format);
  const [preview, setPreview] = useState(false);
  const [version, setVersion] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const input = useRef<HTMLTextAreaElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const slot = id || "new";
  useEffect(() => () => clearTimeout(timer.current), []);
  function schedule() {
    setStatus("Đang lưu…");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (!form.current) return;
      const ok = await autosave(
        slot,
        revision,
        new FormData(form.current),
      ).catch(() => false);
      setStatus(
        ok
          ? "Đã tự lưu bản nháp"
          : "Chưa tự lưu được. Kiểm tra kết nối hoặc tải lại.",
      );
    }, 900);
  }
  function load(draft: Draft) {
    clearTimeout(timer.current);
    setSeed(draft);
    setBody(draft.body);
    setFormat(draft.format);
    setVersion((v) => v + 1);
    setPreview(false);
    setWorking(undefined);
    schedule();
  }
  function insert(before: string, after: string) {
    const el = input.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const text = body.slice(start, end) || "văn bản";
    setBody(body.slice(0, start) + before + text + after + body.slice(end));
    schedule();
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + text.length,
      );
    });
  }
  return (
    <div className="editor">
      {working && (
        <div className="recovery">
          <strong>Có bản tự lưu chưa áp dụng</strong>
          <div className="row">
            <button type="button" onClick={() => load(working)}>
              Mở bản tự lưu
            </button>
            <button
              type="button"
              className="outline"
              onClick={async () => {
                await discard(slot);
                setWorking(undefined);
              }}
            >
              Bỏ bản tự lưu
            </button>
          </div>
        </div>
      )}
      {!!history.length && (
        <div className="history">
          <label>
            Lịch sử chỉnh sửa
            <select
              value=""
              onChange={async (e) => {
                const chosen = Number(e.target.value);
                if (
                  !chosen ||
                  !confirm(
                    "Nạp phiên bản cũ vào trình soạn thảo và thay nội dung đang sửa?",
                  )
                )
                  return;
                const snapshot = await readRevision(id, chosen);
                if (snapshot) load(snapshot);
              }}
            >
              <option value="">
                Chọn bản để khôi phục vào trình soạn thảo
              </option>
              {history.map((row) => (
                <option key={row.revision} value={row.revision}>
                  v{row.revision} · {row.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <form
        ref={form}
        key={version}
        action={saveEntry}
        onChange={schedule}
        onSubmit={() => clearTimeout(timer.current)}
      >
        <input name="id" type="hidden" value={id} />
        <input name="revision" type="hidden" value={revision} />
        <div className="pair">
          <label>
            Loại
            <select name="section" defaultValue={seed.section}>
              <option value="projects">Dự án</option>
              <option value="blog">Bài viết</option>
            </select>
          </label>
          <label>
            Danh mục
            <input name="tag" required maxLength={32} defaultValue={seed.tag} />
          </label>
        </div>
        <label>
          Tiêu đề
          <input
            name="title"
            required
            maxLength={140}
            defaultValue={seed.title}
          />
        </label>
        <label>
          Đường dẫn
          <input
            name="slug"
            required
            maxLength={96}
            placeholder="du-an-moi"
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            defaultValue={seed.slug}
          />
        </label>
        <label>
          Thẻ · tối đa 10, cách nhau bằng dấu phẩy
          <input
            name="tags"
            maxLength={400}
            placeholder="linux, docker"
            defaultValue={seed.tags}
          />
        </label>
        <PhotoSelect name="cover" current={seed.cover} photos={images} />
        <label>
          Tóm tắt
          <textarea
            name="summary"
            required
            maxLength={300}
            defaultValue={seed.summary}
          />
        </label>
        <label>
          Định dạng
          <select
            name="format"
            value={format}
            onChange={(e) => setFormat(e.target.value as Draft["format"])}
          >
            <option value="plain">Văn bản thuần</option>
            <option value="markdown">Markdown</option>
          </select>
        </label>
        <div className="tools">
          {format === "markdown" && <Toolbar insert={insert} />}
          <button
            type="button"
            aria-pressed={preview}
            onClick={() => setPreview(!preview)}
          >
            {preview ? "Ẩn bản xem trước" : "Xem trước"}
          </button>
        </div>
        <textarea
          aria-label="Nội dung bài"
          ref={input}
          rows={12}
          name="body"
          required
          maxLength={50000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        {preview && (
          <div className="preview-content">
            <Preview body={body} markdown={format === "markdown"} />
          </div>
        )}
        <label>
          Liên kết (HTTPS)
          <input
            type="url"
            pattern="https://.*"
            name="url"
            defaultValue={seed.url}
          />
        </label>
        <label>
          Lịch đăng theo giờ Việt Nam (UTC+7)
          <input
            type="datetime-local"
            name="publishAt"
            defaultValue={seed.publishAt}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="published"
            defaultChecked={!!seed.published}
          />{" "}
          Công khai ngay hoặc theo lịch đã chọn
        </label>
        <p>Bỏ chọn để lưu nháp và hủy lịch đăng.</p>
        <div className="row">
          <Submit>Lưu nội dung</Submit>
          <small aria-live="polite">{status}</small>
        </div>
      </form>
    </div>
  );
}

function Toolbar({ insert }: { insert: (a: string, b: string) => void }) {
  return (
    [
      [Bold, "Đậm", "**", "**"],
      [Italic, "Nghiêng", "*", "*"],
      [Heading2, "Tiêu đề phụ", "\n## ", "\n"],
      [List, "Danh sách", "\n- ", "\n"],
      [CodeXml, "Khối mã", "\n```js\n", "\n```\n"],
      [Link2, "Chèn liên kết", "[", "](https://)"],
    ] as const
  ).map(([Icon, label, a, b]) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      key={label}
      onClick={() => insert(a, b)}
    >
      <Icon size={17} />
    </button>
  ));
}
