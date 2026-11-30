import { randomUUID } from "node:crypto";
import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import {
  applyOfferPatch,
  Offer,
  OfferSummary,
  type OfferDraft,
  type OfferPatch,
} from "@jm/shared";
import { db, tableName } from "./client.ts";
import { nextOfferNumber } from "./profiles.ts";

export async function listOffers(userId: string): Promise<OfferSummary[]> {
  const items: Record<string, unknown>[] = [];
  let startKey: Record<string, unknown> | undefined;

  do {
    const page = await db.send(
      new QueryCommand({
        TableName: tableName("OFFERS_TABLE"),
        KeyConditionExpression: "userId = :userId",
        ExpressionAttributeValues: { ":userId": userId },
        ExclusiveStartKey: startKey,
      }),
    );
    items.push(...(page.Items ?? []));
    startKey = page.LastEvaluatedKey;
  } while (startKey);

  return items.map((item) => OfferSummary.parse(item));
}

export async function getOffer(
  userId: string,
  id: string,
): Promise<Offer | undefined> {
  const { Item } = await db.send(
    new GetCommand({
      TableName: tableName("OFFERS_TABLE"),
      Key: { userId, id },
    }),
  );
  return Item ? Offer.parse(Item) : undefined;
}

export async function createOffer(
  userId: string,
  draft: OfferDraft,
): Promise<Offer> {
  const offer: Offer = {
    ...draft,
    id: randomUUID(),
    number: await nextOfferNumber(userId),
    status: "to-send",
    createdAt: new Date().toISOString(),
  };

  await db.send(
    new PutCommand({
      TableName: tableName("OFFERS_TABLE"),
      Item: { userId, ...offer },
      ConditionExpression: "attribute_not_exists(#id)",
      ExpressionAttributeNames: { "#id": "id" },
    }),
  );
  return offer;
}

export async function updateOffer(
  userId: string,
  id: string,
  patch: OfferPatch,
): Promise<Offer | undefined> {
  const offer = await getOffer(userId, id);
  if (!offer) {
    return undefined;
  }

  const updated = applyOfferPatch(offer, patch);
  await db.send(
    new PutCommand({
      TableName: tableName("OFFERS_TABLE"),
      Item: { userId, ...updated },
    }),
  );
  return updated;
}

export async function deleteOffer(userId: string, id: string): Promise<void> {
  await db.send(
    new DeleteCommand({
      TableName: tableName("OFFERS_TABLE"),
      Key: { userId, id },
    }),
  );
}
