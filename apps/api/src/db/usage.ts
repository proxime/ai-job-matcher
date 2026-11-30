import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { db, tableName } from "./client.ts";

export const ANALYSES_PER_USER_PER_MINUTE = 5;
export const DAILY_ANALYSES_PER_USER = 50;
export const DAILY_ANALYSES_FOR_EVERYONE = 400;

const EVERYONE = "everyone";
const SECONDS_TO_KEEP = 3 * 24 * 60 * 60;

export type AnalysisClaim = "granted" | "minute-limit" | "daily-limit";

interface Usage {
  today: number;
  thisMinute: number;
}

async function countAnalysis(userId: string, now: Date): Promise<Usage> {
  const timestamp = now.toISOString();
  const minuteCounter = `minute-${timestamp.slice(11, 16)}`;

  const { Attributes } = await db.send(
    new UpdateCommand({
      TableName: tableName("USAGE_TABLE"),
      Key: { userId, day: timestamp.slice(0, 10) },
      UpdateExpression:
        "ADD analyses :one, #minuteCounter :one SET expiresAt = if_not_exists(expiresAt, :expiresAt)",
      ExpressionAttributeNames: { "#minuteCounter": minuteCounter },
      ExpressionAttributeValues: {
        ":one": 1,
        ":expiresAt": Math.floor(now.getTime() / 1000) + SECONDS_TO_KEEP,
      },
      ReturnValues: "UPDATED_NEW",
    }),
  );

  return {
    today: Attributes?.analyses as number,
    thisMinute: Attributes?.[minuteCounter] as number,
  };
}

export async function claimAnalysis(
  userId: string,
  now = new Date(),
): Promise<AnalysisClaim> {
  const user = await countAnalysis(userId, now);

  if (user.thisMinute > ANALYSES_PER_USER_PER_MINUTE) {
    return "minute-limit";
  }
  if (user.today > DAILY_ANALYSES_PER_USER) {
    return "daily-limit";
  }

  const everyone = await countAnalysis(EVERYONE, now);
  return everyone.today > DAILY_ANALYSES_FOR_EVERYONE
    ? "daily-limit"
    : "granted";
}
