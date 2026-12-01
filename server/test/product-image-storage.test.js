import assert from "node:assert/strict";
import { test } from "node:test";
import { prisma } from "../src/config/prisma.js";
import { publicProductImageUrl } from "../src/modules/storage/storage.controller.js";
import { getPublicProductImage } from "../src/modules/storage/storage.service.js";

const stub = (name, value) => Object.defineProperty(prisma, name, { configurable: true, value });

test("product uploads receive a permanent API URL", () => {
  const req = {
    protocol: "https",
    get: (header) => (header === "host" ? "api.nkemaeronautics.com" : undefined),
  };

  assert.equal(
    publicProductImageUrl(req, "asset-123"),
    "https://api.nkemaeronautics.com/api/storage/product-images/asset-123",
  );
});

test("the public reader only queries product-photo assets", async () => {
  let query;
  stub("fileAsset", {
    findFirst: async (args) => {
      query = args;
      return null;
    },
  });

  await assert.rejects(getPublicProductImage("private-file"), (error) => error.status === 404);
  assert.deepEqual(query, {
    where: { id: "private-file", purpose: "product-photos" },
  });
});
