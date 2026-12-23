import fs from "node:fs";
import path from "node:path";

const config = JSON.parse(fs.readFileSync("profile/config.json", "utf8"));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("No GITHUB_TOKEN found. Skipping live fetch (will use sample data).");
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "nviet-profile-cards"
  },
  body: JSON.stringify({ query, variables: { login: config.username } })
});

if (!res.ok) {
  console.error("GitHub API error:", res.status, await res.text());
  process.exit(1);
}

const json = await res.json();
if (json.errors) {
  console.error("GraphQL errors:", JSON.stringify(json.errors, null, 2));
  process.exit(1);
}

const u = json.data.user;
const repos = u.repositories.nodes || [];
const stars = repos.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);

const langMap = new Map();
for (const r of repos) {
  for (const edge of r.languages?.edges || []) {
    const name = edge.node.name;
    const prev = langMap.get(name) || { name, color: edge.node.color || "#8B5CF6", size: 0 };
    prev.size += edge.size;
    langMap.set(name, prev);
  }
}
const languages = [...langMap.values()].sort((a, b) => b.size - a.size);

const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);

const data = {
  fetchedAt: new Date().toISOString(),
  stats: {
    commits: u.contributionsCollection.totalCommitContributions + u.contributionsCollection.restrictedContributionsCount,
    prs: u.contributionsCollection.totalPullRequestContributions,
    issues: u.contributionsCollection.totalIssueContributions,
    stars,
    repos: u.repositories.totalCount,
    followers: u.followers.totalCount
  },
  totalContributions: u.contributionsCollection.contributionCalendar.totalContributions,
  days,
  languages
};

fs.mkdirSync(path.dirname("profile/data/github.json"), { recursive: true });
fs.writeFileSync("profile/data/github.json", JSON.stringify(data, null, 2));
console.log("Saved profile/data/github.json");
