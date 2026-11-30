#!/usr/bin/env node
import * as cdk from "aws-cdk-lib/core";
import { InfraStack } from "../lib/infra-stack";

const app = new cdk.App();
const env = { region: "eu-north-1" };

new InfraStack(app, "JobMatcherStack", { env, stage: "prod" });
new InfraStack(app, "JobMatcherStack-Dev", { env, stage: "dev" });
