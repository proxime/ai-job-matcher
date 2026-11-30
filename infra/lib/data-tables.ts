import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";

interface DataTablesProps {
  removalPolicy: cdk.RemovalPolicy;
}

export class DataTables extends Construct {
  readonly profiles: dynamodb.TableV2;
  readonly offers: dynamodb.TableV2;
  readonly usage: dynamodb.TableV2;
  readonly drafts: dynamodb.TableV2;

  constructor(scope: Construct, id: string, props: DataTablesProps) {
    super(scope, id);

    this.profiles = new dynamodb.TableV2(this, "Profiles", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      removalPolicy: props.removalPolicy,
    });

    this.offers = new dynamodb.TableV2(this, "Offers", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      removalPolicy: props.removalPolicy,
    });

    this.drafts = new dynamodb.TableV2(this, "Drafts", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "id", type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: "expiresAt",
      billing: dynamodb.Billing.onDemand(),
      removalPolicy: props.removalPolicy,
    });

    this.usage = new dynamodb.TableV2(this, "Usage", {
      partitionKey: { name: "userId", type: dynamodb.AttributeType.STRING },
      sortKey: { name: "day", type: dynamodb.AttributeType.STRING },
      timeToLiveAttribute: "expiresAt",
      billing: dynamodb.Billing.onDemand(),
      removalPolicy: props.removalPolicy,
    });
  }
}
