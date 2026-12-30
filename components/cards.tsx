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
import { ProjectStatus } from "./portfolio-view";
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
            className="card project-card"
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
            <div className="card-meta"><small>{item.tag}</small>{item.section==="projects"&&<ProjectStatus status={item.projectStatus}/>}</div>
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            {item.tags.length>0&&<div className="tech-tags card-tags">{item.tags.slice(0,6).map(t=><span key={t}>{t}</span>)}</div>}
            <span className="card-cta">Xem chi tiết <ArrowUpRight size={17}/></span>
          </Link>
        );
      })}
    </div>
  );
}
