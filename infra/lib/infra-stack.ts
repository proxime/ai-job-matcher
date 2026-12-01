import * as path from "node:path";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as s3deploy from "aws-cdk-lib/aws-s3-deployment";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import { Api } from "./api";
import { Auth } from "./auth";
import { DataTables } from "./data-tables";
import { Monitoring } from "./monitoring";
import { WebSecurityHeaders } from "./web-security-headers";

const webDistPath = path.join(__dirname, "../../apps/web/dist");

export type Stage = "prod" | "dev";

interface InfraStackProps extends cdk.StackProps {
  stage: Stage;
}

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: InfraStackProps) {
    super(scope, id, props);

    const isProd = props.stage === "prod";
    const dataRemovalPolicy = isProd
      ? cdk.RemovalPolicy.RETAIN
      : cdk.RemovalPolicy.DESTROY;

    const webBucket = new s3.Bucket(this, "WebBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const securityHeaders = new WebSecurityHeaders(this, "SecurityHeaders");

    const webDistribution = new cloudfront.Distribution(
      this,
      "WebDistribution",
      {
        comment: `Job Coast web app (${props.stage})`,
        defaultRootObject: "index.html",
        defaultBehavior: {
          origin: origins.S3BucketOrigin.withOriginAccessControl(webBucket),
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          responseHeadersPolicy: securityHeaders.policy,
        },
        errorResponses: [403, 404].map((httpStatus) => ({
          httpStatus,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        })),
      },
    );

    const webUrl = `https://${webDistribution.distributionDomainName}`;

    const tables = new DataTables(this, "Tables", {
      removalPolicy: dataRemovalPolicy,
    });

    const auth = new Auth(this, "Auth", { removalPolicy: dataRemovalPolicy });

    const api = new Api(this, "Api", {
      auth,
      tables,
      allowedOrigins: isProd ? [webUrl] : [webUrl, "http://localhost:5173"],
    });

    new Monitoring(this, "Monitoring", { api });

    new s3deploy.BucketDeployment(this, "WebDeployment", {
      sources: [
        s3deploy.Source.asset(webDistPath),
        s3deploy.Source.jsonData("config.json", {
          apiUrl: api.endpoint,
          userPoolId: auth.userPool.userPoolId,
          userPoolClientId: auth.webClient.userPoolClientId,
        }),
      ],
      destinationBucket: webBucket,
      distribution: webDistribution,
      distributionPaths: ["/*"],
    });

    new cdk.CfnOutput(this, "WebUrl", { value: webUrl });

    new cdk.CfnOutput(this, "ApiUrl", { value: api.endpoint });

    new cdk.CfnOutput(this, "UserPoolId", {
      value: auth.userPool.userPoolId,
    });

    new cdk.CfnOutput(this, "UserPoolClientId", {
      value: auth.webClient.userPoolClientId,
    });

    new cdk.CfnOutput(this, "ProfilesTableName", {
      value: tables.profiles.tableName,
    });

    new cdk.CfnOutput(this, "OffersTableName", {
      value: tables.offers.tableName,
    });
  }
}
