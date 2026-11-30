import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export function tableName(
  variable: "PROFILES_TABLE" | "OFFERS_TABLE" | "USAGE_TABLE" | "DRAFTS_TABLE",
) {
  const name = process.env[variable];
  if (!name) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
  return name;
}
