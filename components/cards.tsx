import {
  ArrowUpRight,
  Cpu,
  Workflow,
  HardDrive,
  BookOpen,
  CodeXml,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { list } from "@/lib/db";
export default function Cards({
  rows,
}: {
  rows: Awaited<ReturnType<typeof list>>;
}) {
  if (!rows.length) return <p>Chưa có nội dung công khai.</p>;
  return (
    <div className="grid">
      {rows.map((item) => {
        const Icon =
          item.section === "blog"
            ? BookOpen
            : { ai: HardDrive, iot: Cpu, automation: Workflow }[
                item.tag.toLowerCase()
              ] || CodeXml;
        return (
          <Link
            key={item.id}
            href={"/" + item.section + "/" + item.slug}
            className="card"
          >
            {item.cover ? (
              <Image
                unoptimized
                src={"/media/" + item.cover}
                width={400}
                height={225}
                className="cover"
                alt=""
              />
            ) : (
              <div className="split">
                <span className="tile">
                  <Icon size={25} />
                </span>
                <ArrowUpRight size={22} />
              </div>
            )}
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            <small>{item.tag}</small>
          </Link>
        );
      })}
    </div>
  );
}
