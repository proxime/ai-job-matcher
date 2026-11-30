import { createHash } from "node:crypto";
import { EXTENSION_ID } from "@jm/shared";
import { expect, it } from "vitest";
import config from "../wxt.config.ts";

it("uses the ID that Chrome derives from the public key in the manifest", async () => {
  const manifest =
    typeof config.manifest === "function"
      ? await config.manifest({} as never)
      : await config.manifest;
  const publicKey = Buffer.from(manifest?.key ?? "", "base64");
  const derivedId = [...createHash("sha256").update(publicKey).digest()]
    .slice(0, 16)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .replace(/[0-9a-f]/g, (hex) =>
      String.fromCharCode("a".charCodeAt(0) + parseInt(hex, 16)),
    );

  expect(derivedId).toBe(EXTENSION_ID);
});
