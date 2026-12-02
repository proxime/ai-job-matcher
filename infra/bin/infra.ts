#!/usr/bin/env node
import * as cdk from "aws-cdk-lib/core";
import { deployEnvironments, deployingRepository, region } from "../config";
import { DeployAccessStack } from "../lib/deploy-access-stack";
import { InfraStack } from "../lib/infra-stack";

const app = new cdk.App();
const env = { region };

new InfraStack(app, "JobMatcherStack", { env, stage: "prod" });
new InfraStack(app, "JobMatcherStack-Dev", { env, stage: "dev" });

new DeployAccessStack(app, "JobMatcherDeployAccess", {
  env,
  repository: deployingRepository,
  environments: deployEnvironments,
});
