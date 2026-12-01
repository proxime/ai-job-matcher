import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sns from "aws-cdk-lib/aws-sns";
import * as ssm from "aws-cdk-lib/aws-ssm";
import * as cdk from "aws-cdk-lib/core";
import { Construct } from "constructs";
import type { Api } from "./api";

export const alarmEmailParameterName = "/job-matcher/alarm-email";

const checkedEvery = cdk.Duration.minutes(5);

interface MonitoringProps {
  api: Api;
}

export class Monitoring extends Construct {
  constructor(scope: Construct, id: string, props: MonitoringProps) {
    super(scope, id);

    const { account } = cdk.Stack.of(this);
    const { httpApi, handler, analyzeHandler } = props.api;

    const alarmTopic = new sns.Topic(this, "AlarmTopic", { enforceSSL: true });

    alarmTopic.addToResourcePolicy(
      new iam.PolicyStatement({
        actions: ["sns:Publish"],
        principals: [new iam.ServicePrincipal("cloudwatch.amazonaws.com")],
        resources: [alarmTopic.topicArn],
        conditions: { StringEquals: { "aws:SourceAccount": account } },
      }),
    );

    new sns.Subscription(this, "AlarmEmail", {
      topic: alarmTopic,
      protocol: sns.SubscriptionProtocol.EMAIL,
      endpoint: ssm.StringParameter.valueForStringParameter(
        this,
        alarmEmailParameterName,
      ),
    });

    const sumOver = { period: checkedEvery, statistic: "Sum" };

    const problems = [
      {
        id: "ApiServerErrors",
        metric: httpApi.metricServerError(sumOver),
        description:
          "The API answered with a 5xx status at least once in 5 minutes.",
      },
      {
        id: "HandlerErrors",
        metric: handler.metricErrors(sumOver),
        description:
          "The API function crashed or timed out at least once in 5 minutes.",
      },
      {
        id: "AnalyzeHandlerErrors",
        metric: analyzeHandler.metricErrors(sumOver),
        description:
          "The analysis function crashed or timed out at least once in 5 minutes.",
      },
    ];

    for (const problem of problems) {
      const alarm = new cloudwatch.Alarm(this, problem.id, {
        metric: problem.metric,
        alarmDescription: problem.description,
        threshold: 1,
        comparisonOperator:
          cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
        evaluationPeriods: 1,
        treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
      });

      alarm.addAlarmAction(new SnsAction(alarmTopic));
    }
  }
}
