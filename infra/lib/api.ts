import * as path from "node:path";
import * as apigateway from "aws-cdk-lib/aws-apigatewayv2";
import { HttpUserPoolAuthorizer } from "aws-cdk-lib/aws-apigatewayv2-authorizers";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import type { Auth } from "./auth";
import type { DataTables } from "./data-tables";

const handlerPath = path.join(__dirname, "../../apps/api/src/handler.ts");

interface ApiProps {
  auth: Auth;
  tables: DataTables;
  allowedOrigins: string[];
}

export class Api extends Construct {
  readonly url: string;

  constructor(scope: Construct, id: string, props: ApiProps) {
    super(scope, id);

    const handler = new nodejs.NodejsFunction(this, "Handler", {
      entry: handlerPath,
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: cdk.Duration.seconds(10),
      bundling: { format: nodejs.OutputFormat.ESM },
      environment: {
        PROFILES_TABLE: props.tables.profiles.tableName,
        OFFERS_TABLE: props.tables.offers.tableName,
      },
    });

    props.tables.profiles.grantReadWriteData(handler);
    props.tables.offers.grantReadWriteData(handler);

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
      authorizer: new HttpUserPoolAuthorizer(
        "Authorizer",
        props.auth.userPool,
        { userPoolClients: [props.auth.webClient] },
      ),
    });

    const stage = new apigateway.HttpStage(this, "Stage", {
      httpApi,
      autoDeploy: true,
      throttle: { rateLimit: 5, burstLimit: 10 },
    });

    this.url = stage.url;
  }
}
