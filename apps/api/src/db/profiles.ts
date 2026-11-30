import { GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { Profile } from "@jm/shared";
import { db, tableName } from "./client.ts";

export async function getProfile(userId: string): Promise<Profile | undefined> {
  const { Item } = await db.send(
    new GetCommand({ TableName: tableName("PROFILES_TABLE"), Key: { userId } }),
  );
  const parsed = Profile.safeParse(Item);
  return parsed.success ? parsed.data : undefined;
}

export async function saveProfile(
  userId: string,
  profile: Profile,
): Promise<Profile> {
  const { Item } = await db.send(
    new GetCommand({ TableName: tableName("PROFILES_TABLE"), Key: { userId } }),
  );

  await db.send(
    new PutCommand({
      TableName: tableName("PROFILES_TABLE"),
      Item: { userId, lastOfferNumber: Item?.lastOfferNumber, ...profile },
    }),
  );
  return profile;
}

export async function nextOfferNumber(userId: string): Promise<number> {
  const { Attributes } = await db.send(
    new UpdateCommand({
      TableName: tableName("PROFILES_TABLE"),
      Key: { userId },
      UpdateExpression: "ADD lastOfferNumber :one",
      ExpressionAttributeValues: { ":one": 1 },
      ReturnValues: "UPDATED_NEW",
    }),
  );
  return Attributes?.lastOfferNumber as number;
}
