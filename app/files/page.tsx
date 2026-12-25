import { files } from "@/lib/db";
export const metadata = { title: "Kho tệp" };
export default async function Files() {
  const rows = await files();
  return (
    <section>
      <h1>Kho tệp</h1>
      {!rows.length && <p>Chưa có tệp công khai.</p>}
      {rows.map((f) => (
        <a key={f.id} className="panel split" href={"/download/" + f.id}>
          <strong>{f.name}</strong>
          <span>{Math.ceil(f.size / 1024)} KB ↓</span>
        </a>
      ))}
    </section>
  );
}
