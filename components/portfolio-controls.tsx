"use client";
import { deletePortfolio } from "@/app/admin/portfolio-actions";
import type { Kind } from "@/lib/portfolio";
export function DeletePortfolio({id,kind}:{id:string;kind:Kind}){
  return <form action={deletePortfolio} onSubmit={e=>{if(!confirm("Xóa vĩnh viễn mục này?"))e.preventDefault();}}>
    <input type="hidden" name="id" value={id}/><input type="hidden" name="kind" value={kind}/><button className="danger">Xóa mục</button>
  </form>;
}
