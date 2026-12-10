import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
if (process.env.GITHUB_ACTIONS && process.env.GITHUB_EVENT_PATH) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const base = event.pull_request?.base.sha ?? event.before;
  if (base && /^[a-f0-9]{40}$/.test(base) && !/^0+$/.test(base)) {
    const git = (args) =>
      execFileSync("git", args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    try {
      git(["cat-file", "-e", base]);
    } catch {
      git(["fetch", "--depth=1", "origin", base]);
    }
    const files = git(["diff", "--name-only", base, "HEAD"]).trim().split("\n");
    if (
      files.some((file) => file.startsWith("src/")) &&
      !files.includes("docs/USER-GUIDE.md")
    )
      throw Error(
        "Update the in-app user guide alongside application changes.",
      );
  }
}
