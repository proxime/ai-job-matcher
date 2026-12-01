import { Match, Template } from "aws-cdk-lib/assertions";
import * as cdk from "aws-cdk-lib/core";
import { InfraStack, type Stage } from "../lib/infra-stack";
import { alarmEmailParameterName } from "../lib/monitoring";

const templateFor = (stage: Stage) =>
  Template.fromStack(
    new InfraStack(new cdk.App(), "TestStack", {
      env: { region: "eu-north-1" },
      stage,
    }),
  );

const template = templateFor("prod");
const devTemplate = templateFor("dev");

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

test("CloudFront adds security headers to every response", () => {
  const [policyId, policy] = Object.entries(
    template.findResources("AWS::CloudFront::ResponseHeadersPolicy"),
  )[0];
  const headers =
    policy.Properties.ResponseHeadersPolicyConfig.SecurityHeadersConfig;
  const contentSecurityPolicy: string =
    headers.ContentSecurityPolicy.ContentSecurityPolicy;

  template.hasResourceProperties("AWS::CloudFront::Distribution", {
    DistributionConfig: {
      DefaultCacheBehavior: { ResponseHeadersPolicyId: { Ref: policyId } },
    },
  });
  expect(contentSecurityPolicy.split("; ")).toEqual(
    expect.arrayContaining([
      "default-src 'self'",
      "script-src 'self'",
      "connect-src 'self' https://*.execute-api.eu-north-1.amazonaws.com https://cognito-idp.eu-north-1.amazonaws.com",
      "frame-ancestors 'none'",
    ]),
  );
  expect(headers).toMatchObject({
    StrictTransportSecurity: {
      AccessControlMaxAgeSec: 31536000,
      Override: true,
    },
    ContentTypeOptions: { Override: true },
    FrameOptions: { FrameOption: "DENY" },
    ReferrerPolicy: { ReferrerPolicy: "strict-origin-when-cross-origin" },
  });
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

test("all four tables survive stack deletion", () => {
  template.resourceCountIs("AWS::DynamoDB::GlobalTable", 4);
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

test("analyzed drafts are kept per user and expire on their own", () => {
  const draftTables = Object.values(
    template.findResources("AWS::DynamoDB::GlobalTable"),
  ).filter(
    (table) =>
      JSON.stringify(table.Properties.KeySchema) ===
        JSON.stringify([
          { AttributeName: "userId", KeyType: "HASH" },
          { AttributeName: "id", KeyType: "RANGE" },
        ]) && table.Properties.TimeToLiveSpecification?.Enabled === true,
  );

  expect(draftTables).toHaveLength(1);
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
  const corsOf = (stack: Template) =>
    Object.values(stack.findResources("AWS::ApiGatewayV2::Api"))[0].Properties
      .CorsConfiguration.AllowOrigins as unknown[];

  expect(corsOf(template)).toHaveLength(1);
  expect(corsOf(template)).not.toContain("http://localhost:5173");
  expect(corsOf(devTemplate)).toContain("http://localhost:5173");
});

test("the web app gets its settings from a generated config file", () => {
  const deployment = Object.values(
    template.findResources("Custom::CDKBucketDeployment"),
  )[0].Properties;
  const settings = JSON.stringify(deployment.SourceMarkers);

  expect(deployment.SourceObjectKeys).toHaveLength(2);
  expect(settings).toContain("ApiEndpoint");
  expect(settings).toContain("AuthUserPool");
  expect(settings).toContain("WebClient");
});

test("the development stack leaves nothing behind when it is deleted", () => {
  devTemplate.allResources("AWS::DynamoDB::GlobalTable", {
    DeletionPolicy: "Delete",
  });
  devTemplate.hasResource("AWS::Cognito::UserPool", {
    DeletionPolicy: "Delete",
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
    AccessTokenValidity: 480,
    IdTokenValidity: 480,
    TokenValidityUnits: { AccessToken: "minutes", IdToken: "minutes" },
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

test("server errors and function failures raise an alarm", () => {
  const watchedMetrics = Object.values(
    template.findResources("AWS::CloudWatch::Alarm"),
  ).map((alarm) => {
    const { Namespace, MetricName, Threshold, TreatMissingData } =
      alarm.Properties;
    expect(alarm.Properties.AlarmActions).toHaveLength(1);
    expect({ Threshold, TreatMissingData }).toEqual({
      Threshold: 1,
      TreatMissingData: "notBreaching",
    });
    return `${Namespace} ${MetricName}`;
  });

  expect(watchedMetrics.sort()).toEqual([
    "AWS/ApiGateway 5xx",
    "AWS/Lambda Errors",
    "AWS/Lambda Errors",
  ]);
});

test("alarms are emailed to an address kept outside the repository", () => {
  const [parameterId] = Object.entries(template.toJSON().Parameters).find(
    ([, parameter]) =>
      (parameter as { Default?: string }).Default === alarmEmailParameterName,
  )!;

  template.hasResourceProperties("AWS::SNS::Subscription", {
    Protocol: "email",
    Endpoint: { Ref: parameterId },
  });
  template.hasResourceProperties("AWS::SNS::TopicPolicy", {
    PolicyDocument: {
      Statement: Match.arrayWith([
        Match.objectLike({
          Action: "sns:Publish",
          Effect: "Allow",
          Principal: { Service: "cloudwatch.amazonaws.com" },
        }),
      ]),
    },
  });
});

test("the stack outputs the web address, the API address and the table names", () => {
  template.hasOutput("ApiUrl", {});
  template.hasOutput("WebUrl", {});
  template.hasOutput("ProfilesTableName", {});
  template.hasOutput("OffersTableName", {});
});
