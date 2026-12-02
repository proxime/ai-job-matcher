import type { GitHubRepository } from "./lib/deploy-access-stack";

export const region = "eu-north-1";

export const deployingRepository: GitHubRepository = {
  owner: "proxime",
  ownerId: 53379886,
  name: "ai-job-matcher",
  id: 1473436844,
};

export const deployEnvironments = ["dev", "prod"];
