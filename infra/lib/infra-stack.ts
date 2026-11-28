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

const webDistPath = path.join(__dirname, "../../apps/web/dist");

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const webBucket = new s3.Bucket(this, "WebBucket", {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const webDistribution = new cloudfront.Distribution(
      this,
      "WebDistribution",
      {
        comment: "Job Coast web app",
        defaultRootObject: "index.html",
        defaultBehavior: {
          origin: origins.S3BucketOrigin.withOriginAccessControl(webBucket),
          viewerProtocolPolicy:
            cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        },
        errorResponses: [403, 404].map((httpStatus) => ({
          httpStatus,
          responseHttpStatus: 200,
          responsePagePath: "/index.html",
        })),
      },
    );

    new s3deploy.BucketDeployment(this, "WebDeployment", {
      sources: [s3deploy.Source.asset(webDistPath)],
      destinationBucket: webBucket,
      distribution: webDistribution,
      distributionPaths: ["/*"],
    });

    const webUrl = `https://${webDistribution.distributionDomainName}`;

    const tables = new DataTables(this, "Tables");

    const auth = new Auth(this, "Auth");

    const api = new Api(this, "Api", {
      auth,
      tables,
      allowedOrigins: [webUrl, "http://localhost:5173"],
    });

    new cdk.CfnOutput(this, "WebUrl", { value: webUrl });

    new cdk.CfnOutput(this, "ApiUrl", { value: api.url });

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
