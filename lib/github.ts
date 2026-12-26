import { z } from "zod";
import type { Repository } from "./content";
const slug = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9._-]{1,100}$/;
export const repositoryName = z
  .string()
  .trim()
  .transform((value) =>
    value
      .replace(/^https:\/\/github\.com\//i, "")
      .replace(/\/$/, "")
      .replace(/\.git$/, ""),
  )
  .pipe(z.string().regex(slug))
  .refine((value) => ![".", ".."].includes(value.split("/")[1]));
const metadata = z.object({
  id: z.number().int().positive(),
  private: z.literal(false),
  full_name: z.string().regex(slug),
  name: z.string().min(1).max(100),
  description: z.string().nullable(),
  language: z.string().nullable(),
  stargazers_count: z.number().int().nonnegative(),
  forks_count: z.number().int().nonnegative(),
});

export async function readRepository(
  input: string,
  request: typeof fetch = fetch,
) {
  const name = repositoryName.parse(input);
  const response = await request("https://api.github.com/repos/" + name, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "personal-platform",
    },
    signal: AbortSignal.timeout(7000),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) throw Error("Repository unavailable");
  const data = metadata.parse(await response.json());
  if (name.toLowerCase() !== data.full_name.toLowerCase())
    throw Error("Repository mismatch");
  const github: Repository = {
    id: data.id,
    fullName: data.full_name,
    language: data.language,
    stars: data.stargazers_count,
    forks: data.forks_count,
    refreshed: new Date().toISOString(),
  };
  const description = data.description?.trim() || data.full_name;
  return {
    github,
    title: data.name,
    slug: "github-" + data.id,
    url: "https://github.com/" + data.full_name,
    section: "projects",
    tag: data.language?.slice(0, 32) || "GitHub",
    summary: description.slice(0, 300),
    body: description.slice(0, 50000),
    published: false,
  };
}

// Metadata updates must not replace an owner's title, draft or publication state.
export async function storeRepository(
  client: Pick<import("pg").PoolClient, "query">,
  repo: Awaited<ReturnType<typeof readRepository>>,
) {
  const result = await client.query(
    `INSERT INTO entries(section,slug,title,summary,body,tag,url,github)
 VALUES ('projects',$1,$2,$3,$4,$5,$6,$7)
 ON CONFLICT ((github->>'id')) WHERE github IS NOT NULL
 DO UPDATE SET github=excluded.github RETURNING id`,
    [
      repo.slug,
      repo.title,
      repo.summary,
      repo.body,
      repo.tag,
      repo.url,
      repo.github,
    ],
  );
  return result.rows[0].id as string;
}
