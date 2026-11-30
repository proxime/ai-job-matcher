import { createHash } from "node:crypto";
import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { OfferDraft } from "@jm/shared";
import { db, tableName } from "./client.ts";

const SECONDS_TO_KEEP = 14 * 24 * 60 * 60;

const secondsSinceEpoch = (date: Date) => Math.floor(date.getTime() / 1000);

export function draftIdFor(pageUrl: string) {
  const { origin, pathname, search } = new URL(pageUrl);
  return createHash("sha256")
    .update(origin + pathname + search)
    .digest("hex")
    .slice(0, 32);
}

export async function saveDraft(
  userId: string,
  pageUrl: string,
  draft: OfferDraft,
  now = new Date(),
): Promise<string> {
  const id = draftIdFor(pageUrl);

  await db.send(
    new PutCommand({
      TableName: tableName("DRAFTS_TABLE"),
      Item: {
        userId,
        id,
        ...draft,
        expiresAt: secondsSinceEpoch(now) + SECONDS_TO_KEEP,
      },
    }),
  );
  return id;
}

export async function getDraft(
  userId: string,
  id: string,
  now = new Date(),
): Promise<OfferDraft | undefined> {
  const { Item } = await db.send(
    new GetCommand({
      TableName: tableName("DRAFTS_TABLE"),
      Key: { userId, id },
    }),
  );

  if (!Item || Item.expiresAt <= secondsSinceEpoch(now)) {
    return undefined;
  }
  const parsed = OfferDraft.safeParse(Item);
  return parsed.success ? parsed.data : undefined;
}
