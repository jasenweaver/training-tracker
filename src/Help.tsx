import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import guide from "../docs/USER-GUIDE.md?raw";
import { Empty } from "./ui";

function emphasis(line: string) {
  return line
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    );
}

const topics = guide
  .trim()
  .split(/^## /m)
  .slice(1)
  .map((section) => {
    const [title, ...lines] = section.trim().split("\n");
    return {
      title,
      blocks: lines
        .join("\n")
        .trim()
        .split(/\n\s*\n/),
      search: section.toLowerCase(),
    };
  });

function Instructions({ block }: { block: string }) {
  if (block.startsWith("### ")) return <h3>{block.slice(4)}</h3>;
  const lines = block.split("\n");
  if (/^1\. /.test(block))
    return (
      <ol>
        {lines.map((line) => (
          <li key={line}>{emphasis(line.replace(/^\d+\. /, ""))}</li>
        ))}
      </ol>
    );
  if (block.startsWith("["))
    return (
      <div className="guide-links">
        {lines.map((line) => {
          const match = line.match(
            /^\[([^\]]+)\]\(https:\/\/jasenweaver\.github\.io\/training-tracker\/(#\/[^)]+)\)$/,
          );
          return match ? (
            <a key={line} href={match[2]}>
              {match[1]} <ArrowRight size={15} />
            </a>
          ) : null;
        })}
      </div>
    );
  return <p>{emphasis(block)}</p>;
}

export function Help() {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = topics.filter((t) =>
    words.every((w) => t.search.includes(w)),
  );
  return (
    <section className="guide">
      <h1>Help & user guide</h1>
      <p>
        On a phone, find all sections under <strong>More</strong>. On a larger
        screen, use the sidebar.
      </p>
      <label className="search">
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Search the user guide"
          placeholder="Search the guide, e.g. delete workout"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {words.length > 0 && (
        <p role="status">
          {results.length} matching {results.length === 1 ? "topic" : "topics"}{" "}
          <button className="textbtn" onClick={() => setQuery("")}>
            Clear search
          </button>
        </p>
      )}
      {results.map((topic) => (
        <details
          className="guide-topic"
          key={topic.title + "-" + (words.length > 0)}
          open={topic === topics[0] || results.length === 1 || undefined}
        >
          <summary>{topic.title}</summary>
          {topic.blocks.map((block) => (
            <Instructions key={block} block={block} />
          ))}
        </details>
      ))}
      {!results.length && (
        <Empty>Try a screen name such as Programs, History or Settings.</Empty>
      )}
    </section>
  );
}
