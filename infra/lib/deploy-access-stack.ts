import * as iam from "aws-cdk-lib/aws-iam";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";

const tokenIssuer = "token.actions.githubusercontent.com";
const tokenAudience = "sts.amazonaws.com";
const bootstrapQualifier = cdk.DefaultStackSynthesizer.DEFAULT_QUALIFIER;

export interface GitHubRepository {
  owner: string;
  ownerId: number;
  name: string;
  id: number;
}

interface DeployAccessStackProps extends cdk.StackProps {
  repository: GitHubRepository;
  environments: string[];
}

export class DeployAccessStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: DeployAccessStackProps) {
    super(scope, id, props);

    const { owner, ownerId, name, id: repositoryId } = props.repository;
    const repositorySubject = `repo:${owner}@${ownerId}/${name}@${repositoryId}`;

    const gitHub = new iam.OidcProviderNative(this, "GitHub", {
      url: `https://${tokenIssuer}`,
      clientIds: [tokenAudience],
    });

    const deployRole = new iam.Role(this, "DeployRole", {
      description: "Assumed by GitHub Actions to deploy the CDK stacks",
      maxSessionDuration: cdk.Duration.hours(1),
      assumedBy: new iam.FederatedPrincipal(
        gitHub.oidcProviderArn,
        {
          StringEquals: {
            [`${tokenIssuer}:aud`]: tokenAudience,
            [`${tokenIssuer}:sub`]: props.environments.map(
              (environment) =>
                `${repositorySubject}:environment:${environment}`,
            ),
          },
        },
        "sts:AssumeRoleWithWebIdentity",
      ),
    });

    deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ["sts:AssumeRole"],
        resources: [
          cdk.Stack.of(this).formatArn({
            service: "iam",
            region: "",
            resource: "role",
            resourceName: `cdk-${bootstrapQualifier}-*-role-${this.account}-${this.region}`,
          }),
        ],
      }),
    );

    new cdk.CfnOutput(this, "DeployRoleArn", { value: deployRole.roleArn });
  }
}
