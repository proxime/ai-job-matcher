import * as path from "node:path";
import * as apigateway from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as iam from "aws-cdk-lib/aws-iam";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import type { Auth } from "./auth";
import type { DataTables } from "./data-tables";

const handlerPath = path.join(__dirname, "../../apps/api/src/handler.ts");

const analysisModel = "anthropic.claude-haiku-4-5-20251001-v1:0";
const analysisInferenceProfile = `eu.${analysisModel}`;

const sharedFunctionProps = {
  entry: handlerPath,
  runtime: lambda.Runtime.NODEJS_24_X,
  architecture: lambda.Architecture.ARM_64,
  bundling: {
    format: nodejs.OutputFormat.ESM,
    banner:
      "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
};

interface ApiProps {
  auth: Auth;
  tables: DataTables;
  allowedOrigins: string[];
}

export class Api extends Construct {
  readonly endpoint: string;
  readonly httpApi: apigateway.HttpApi;
  readonly handler: lambda.IFunction;
  readonly analyzeHandler: lambda.IFunction;

  constructor(scope: Construct, id: string, props: ApiProps) {
    super(scope, id);

    const handler = new nodejs.NodejsFunction(this, "Handler", {
      ...sharedFunctionProps,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      environment: {
        PROFILES_TABLE: props.tables.profiles.tableName,
        OFFERS_TABLE: props.tables.offers.tableName,
        DRAFTS_TABLE: props.tables.drafts.tableName,
      },
    });

    props.tables.profiles.grantReadWriteData(handler);
    props.tables.offers.grantReadWriteData(handler);
    props.tables.drafts.grantReadData(handler);

    const analyzeHandler = new nodejs.NodejsFunction(this, "AnalyzeHandler", {
      ...sharedFunctionProps,
      memorySize: 512,
      timeout: cdk.Duration.seconds(29),
      environment: {
        PROFILES_TABLE: props.tables.profiles.tableName,
        USAGE_TABLE: props.tables.usage.tableName,
        DRAFTS_TABLE: props.tables.drafts.tableName,
        ANALYSIS_MODEL_ID: analysisInferenceProfile,
      },
    });

    props.tables.profiles.grantReadData(analyzeHandler);
    props.tables.usage.grant(analyzeHandler, "dynamodb:UpdateItem");
    props.tables.drafts.grant(analyzeHandler, "dynamodb:PutItem");

    analyzeHandler.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ["bedrock:InvokeModel"],
        resources: [
          cdk.Stack.of(this).formatArn({
            service: "bedrock",
            resource: "inference-profile",
            resourceName: analysisInferenceProfile,
          }),
          `arn:aws:bedrock:eu-*::foundation-model/${analysisModel}`,
        ],
      }),
    );

    const httpApi = new apigateway.HttpApi(this, "HttpApi", {
      createDefaultStage: false,
      corsPreflight: {
        allowOrigins: props.allowedOrigins,
        allowMethods: [
          apigateway.CorsHttpMethod.GET,
          apigateway.CorsHttpMethod.POST,
          apigateway.CorsHttpMethod.PUT,
          apigateway.CorsHttpMethod.PATCH,
          apigateway.CorsHttpMethod.DELETE,
        ],
        allowHeaders: ["content-type", "authorization"],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const authorizer = new HttpUserPoolAuthorizer(
      "Authorizer",
      props.auth.userPool,
      { userPoolClients: [props.auth.webClient] },
    );

    httpApi.addRoutes({
      path: "/{proxy+}",
      methods: [
        apigateway.HttpMethod.GET,
        apigateway.HttpMethod.POST,
        apigateway.HttpMethod.PUT,
        apigateway.HttpMethod.PATCH,
        apigateway.HttpMethod.DELETE,
      ],
      integration: new HttpLambdaIntegration("Integration", handler),
      authorizer,
    });

    httpApi.addRoutes({
      path: "/analyze",
      methods: [apigateway.HttpMethod.POST],
      integration: new HttpLambdaIntegration(
        "AnalyzeIntegration",
        analyzeHandler,
      ),
      authorizer,
    });

    new apigateway.HttpStage(this, "Stage", {
      httpApi,
      autoDeploy: true,
      throttle: { rateLimit: 5, burstLimit: 10 },
    });

    this.endpoint = httpApi.apiEndpoint;
    this.httpApi = httpApi;
    this.handler = handler;
    this.analyzeHandler = analyzeHandler;
  }
}
