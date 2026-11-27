import { getPublicProductImage, serializeFileAsset, uploadFileToStorage } from "./storage.service.js";

export function publicProductImageUrl(req, assetId) {
  return `${req.protocol}://${req.get("host")}/api/storage/product-images/${assetId}`;
}

export async function upload(req, res) {
  // Uploads are always unattached; linking to a request happens in request.service, scoped to the owner.
  const asset = await uploadFileToStorage(req.file, {
    ownerId: req.user.id,
    purpose: req.body.purpose || "general",
  });

  const response = await serializeFileAsset(asset);
  if (asset.purpose === "product-photos") {
    response.url = publicProductImageUrl(req, asset.id);
  }

  res.status(201).json(response);
}

export async function productImage(req, res) {
  const { asset, object } = await getPublicProductImage(req.params.assetId);

  res.set({
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Type": object.ContentType || asset.mimeType || "application/octet-stream",
    "Cross-Origin-Resource-Policy": "cross-origin",
  });
  if (object.ContentLength != null) res.set("Content-Length", String(object.ContentLength));
  if (object.ETag) res.set("ETag", object.ETag);

  object.Body.pipe(res);
}
