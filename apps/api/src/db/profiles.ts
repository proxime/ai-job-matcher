import { GetCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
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
  await db.send(
    new UpdateCommand({
      TableName: tableName("PROFILES_TABLE"),
      Key: { userId },
      UpdateExpression:
        "SET #headline = :headline, #yearsOfExperience = :yearsOfExperience, #skills = :skills, #languages = :languages, #minRatePlnPerHour = :minRatePlnPerHour, #preferences = :preferences",
      ExpressionAttributeNames: {
        "#headline": "headline",
        "#yearsOfExperience": "yearsOfExperience",
        "#skills": "skills",
        "#languages": "languages",
        "#minRatePlnPerHour": "minRatePlnPerHour",
        "#preferences": "preferences",
      },
      ExpressionAttributeValues: {
        ":headline": profile.headline,
        ":yearsOfExperience": profile.yearsOfExperience,
        ":skills": profile.skills,
        ":languages": profile.languages,
        ":minRatePlnPerHour": profile.minRatePlnPerHour,
        ":preferences": profile.preferences,
      },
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
