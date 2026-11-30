import { Match, Template } from "aws-cdk-lib/assertions";
import * as cdk from "aws-cdk-lib/core";
import { InfraStack } from "../lib/infra-stack";

const template = Template.fromStack(
  new InfraStack(new cdk.App(), "TestStack", {
    env: { region: "eu-north-1" },
  }),
);

test("the web bucket is private", () => {
  template.hasResourceProperties("AWS::S3::Bucket", {
    PublicAccessBlockConfiguration: {
      BlockPublicAcls: true,
      BlockPublicPolicy: true,
      IgnorePublicAcls: true,
      RestrictPublicBuckets: true,
    },
  });
});

test("CloudFront reads the bucket through origin access control", () => {
  template.resourceCountIs("AWS::CloudFront::OriginAccessControl", 1);
});

test("unknown paths fall back to index.html for client-side routing", () => {
  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultRootObject: "index.html",
      DefaultCacheBehavior: { ViewerProtocolPolicy: "redirect-to-https" },
      CustomErrorResponses: Match.arrayWith([
        Match.objectLike({
          ErrorCode: 403,
          ResponseCode: 200,
          ResponsePagePath: "/index.html",
        }),
        Match.objectLike({
          ErrorCode: 404,
          ResponseCode: 200,
          ResponsePagePath: "/index.html",
        }),
      ]),
    },
  });
});

test("profiles are keyed by user", () => {
  template.hasResourceProperties("AWS::DynamoDB::GlobalTable", {
    KeySchema: [{ AttributeName: "userId", KeyType: "HASH" }],
    BillingMode: "PAY_PER_REQUEST",
  });
});

test("offers are keyed by user and offer id", () => {
  template.hasResourceProperties("AWS::DynamoDB::GlobalTable", {
    KeySchema: [
      { AttributeName: "userId", KeyType: "HASH" },
      { AttributeName: "id", KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  });
});

test("daily usage is counted per user and day and expires on its own", () => {
  template.hasResourceProperties("AWS::DynamoDB::GlobalTable", {
    KeySchema: [
      { AttributeName: "userId", KeyType: "HASH" },
      { AttributeName: "day", KeyType: "RANGE" },
    ],
    TimeToLiveSpecification: { AttributeName: "expiresAt", Enabled: true },
  });
});

test("all three tables survive stack deletion", () => {
  template.resourceCountIs("AWS::DynamoDB::GlobalTable", 3);
  template.allResources("AWS::DynamoDB::GlobalTable", {
    DeletionPolicy: "Retain",
  });
});

test("the API function knows both tables and may read and write them", () => {
  template.hasResourceProperties("AWS::Lambda::Function", {
    Runtime: "nodejs24.x",
    Environment: {
      Variables: {
        PROFILES_TABLE: Match.anyValue(),
        OFFERS_TABLE: Match.anyValue(),
      },
    },
  });
  template.hasResourceProperties("AWS::IAM::Policy", {
    PolicyDocument: {
      Statement: Match.arrayWith([
        Match.objectLike({
          Action: Match.arrayWith(["dynamodb:Query", "dynamodb:PutItem"]),
          Effect: "Allow",
        }),
      ]),
    },
  });
});

test("only the analyze function may call the model, and only Haiku 4.5", () => {
  template.hasResourceProperties("AWS::Lambda::Function", {
    Timeout: 29,
    Environment: {
      Variables: {
        USAGE_TABLE: Match.anyValue(),
        ANALYSIS_MODEL_ID: "eu.anthropic.claude-haiku-4-5-20251001-v1:0",
      },
    },
  });

  const bedrockStatements = Object.values(
    template.findResources("AWS::IAM::Policy"),
  )
    .flatMap((policy) => policy.Properties.PolicyDocument.Statement)
    .filter((statement) =>
      JSON.stringify(statement.Action).includes("bedrock:"),
    );

  expect(bedrockStatements).toHaveLength(1);
  expect(bedrockStatements[0].Action).toBe("bedrock:InvokeModel");
  expect(JSON.stringify(bedrockStatements[0].Resource)).toContain(
    "inference-profile/eu.anthropic.claude-haiku-4-5-20251001-v1:0",
  );
  expect(JSON.stringify(bedrockStatements[0].Resource)).toContain(
    "arn:aws:bedrock:eu-*::foundation-model/anthropic.claude-haiku-4-5-20251001-v1:0",
  );
});

test("the HTTP API is throttled and allows only known origins", () => {
  template.hasResourceProperties("AWS::ApiGatewayV2::Stage", {
    DefaultRouteSettings: {
      ThrottlingRateLimit: 5,
      ThrottlingBurstLimit: 10,
    },
  });
  template.hasResourceProperties("AWS::ApiGatewayV2::Api", {
    CorsConfiguration: {
      AllowOrigins: Match.arrayWith(["http://localhost:5173"]),
    },
  });
});

test("anyone can sign up with an email and the user pool is kept", () => {
  template.hasResourceProperties("AWS::Cognito::UserPool", {
    UsernameAttributes: ["email"],
    AutoVerifiedAttributes: ["email"],
    AdminCreateUserConfig: { AllowAdminCreateUserOnly: false },
  });
  template.hasResource("AWS::Cognito::UserPool", { DeletionPolicy: "Retain" });
});

test("the web client is public and signs in with SRP", () => {
  template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
    GenerateSecret: Match.absent(),
    ExplicitAuthFlows: Match.arrayWith(["ALLOW_USER_SRP_AUTH"]),
    EnableTokenRevocation: true,
  });
});

test("every API route requires a signed-in user", () => {
  const routes = Object.values(
    template.findResources("AWS::ApiGatewayV2::Route"),
  );

  expect(routes).toHaveLength(6);
  for (const route of routes) {
    expect(route.Properties.AuthorizationType).toBe("JWT");
    expect(route.Properties.AuthorizerId).toBeDefined();
  }
});

test("preflight requests never reach the function", () => {
  const routeKeys = Object.values(
    template.findResources("AWS::ApiGatewayV2::Route"),
  ).map((route) => route.Properties.RouteKey);

  expect([...routeKeys].sort()).toEqual([
    "DELETE /{proxy+}",
    "GET /{proxy+}",
    "PATCH /{proxy+}",
    "POST /analyze",
    "POST /{proxy+}",
    "PUT /{proxy+}",
  ]);
});

test("the stack outputs the web address, the API address and the table names", () => {
  template.hasOutput("ApiUrl", {});
  template.hasOutput("WebUrl", {});
  template.hasOutput("ProfilesTableName", {});
  template.hasOutput("OffersTableName", {});
});
