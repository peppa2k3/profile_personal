import { photos } from "@/lib/media";
import { pool } from "@/lib/db";
import { requireOwner } from "@/lib/owner";
import { optimize } from "@/lib/images";
import { Submit, Remove } from "@/components/controls";
import { redirect } from "next/navigation";
import Image from "next/image";
async function add(data: FormData) {
  "use server";
  await requireOwner();
  const file = data.get("photo");
  const label = String(data.get("label") || "").trim();
  if (
    !(file instanceof File) ||
    file.size > 5242880 ||
    !label ||
    label.length > 120
  )
    redirect("/admin?tab=media&status=invalid");
  const bytes = await optimize(Buffer.from(await file.arrayBuffer())).catch(
    () => null,
  );
  if (!bytes) redirect("/admin?tab=media&status=invalid");
  await pool.query("INSERT INTO media (label,bytes) VALUES ($1,$2)", [
    label,
    bytes,
  ]);
  redirect("/admin?tab=media&status=saved");
}
export default async function Gallery() {
  const images = await photos();
  return (
    <>
      <form className="panel" action={add}>
        <h2>Thư viện ảnh</h2>
        <p>
          Ảnh chỉ hiển thị công khai khi làm avatar hoặc ảnh bìa nội dung đã
          đăng.
        </p>
        <label>
          Tên ảnh
          <input name="label" required maxLength={120} />
        </label>
        <label>
          Ảnh JPG, PNG hoặc WebP · tối đa 5 MB
          <input
            name="photo"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
          />
        </label>
        <Submit>Thêm ảnh</Submit>
      </form>
      <div className="grid">
        {images.map((image) => (
          <article className="panel" key={image.id}>
            <Image
              className="cover"
              unoptimized
              width={320}
              height={180}
              alt={image.label}
              src={"/admin/media/" + image.id}
            />
            <h3>{image.label}</h3>
            <small>{image.visible ? "Đang công khai" : "Riêng tư"}</small>
            <Remove tab="media" id={image.id} />
          </article>
        ))}
      </div>
    </>
  );
}
