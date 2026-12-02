import { Template } from "aws-cdk-lib/assertions";
import * as cdk from "aws-cdk-lib/core";
import { DeployAccessStack } from "../lib/deploy-access-stack";

const template = Template.fromStack(
  new DeployAccessStack(new cdk.App(), "TestDeployAccess", {
    env: { region: "eu-north-1" },
    repository: { owner: "owner", ownerId: 1, name: "repository", id: 2 },
    environments: ["dev", "prod"],
  }),
);

const roles = Object.values(template.findResources("AWS::IAM::Role"));

test("GitHub is trusted as an identity provider for AWS only", () => {
  template.hasResourceProperties("AWS::IAM::OIDCProvider", {
    Url: "https://token.actions.githubusercontent.com",
    ClientIdList: ["sts.amazonaws.com"],
  });
});

test("only the deployment environments of one repository get the role", () => {
  expect(roles).toHaveLength(1);

  const [statement, ...otherStatements] =
    roles[0].Properties.AssumeRolePolicyDocument.Statement;

  expect(otherStatements).toHaveLength(0);
  expect(statement.Action).toBe("sts:AssumeRoleWithWebIdentity");
  expect(statement.Condition).toEqual({
    StringEquals: {
      "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
      "token.actions.githubusercontent.com:sub": [
        "repo:owner@1/repository@2:environment:dev",
        "repo:owner@1/repository@2:environment:prod",
      ],
    },
  });
});

test("the role can do nothing but assume the CDK bootstrap roles", () => {
  expect(roles[0].Properties.ManagedPolicyArns).toBeUndefined();

  const statements = Object.values(
    template.findResources("AWS::IAM::Policy"),
  ).flatMap((policy) => policy.Properties.PolicyDocument.Statement);

  expect(statements).toHaveLength(1);
  expect(statements[0].Action).toBe("sts:AssumeRole");
  expect(JSON.stringify(statements[0].Resource)).toContain(
    ":role/cdk-hnb659fds-*-role-",
  );
});
