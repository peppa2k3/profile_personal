import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

export default function ArticleBody({
  body,
  markdown,
}: {
  body: string;
  markdown: boolean;
}) {
  if (!markdown) return <p className="prose">{body}</p>;
  return (
    <div className="markdown">
      <Markdown
        skipHtml
        remarkPlugins={[gfm]}
        rehypePlugins={[highlight]}
        disallowedElements={["img"]}
        components={{ h1: ({ children }) => <h2>{children}</h2> }}
      >
        {body}
      </Markdown>
    </div>
  );
}
