import { HttpError } from "../../shared/errors/HttpError.js";
import { ROLES } from "../platform/platform.constants.js";
import {
  PUBLIC_PURPOSES,
  getPublicProductImage,
  isPublicKey,
  publicUrlForKey,
  serializeFileAsset,
  signedUrlForKey,
  uploadFileToStorage,
} from "./storage.service.js";
import { IMAGE_TYPES } from "./upload.middleware.js";

// Older permanent product-photo address (/api/storage/product-images/<assetId>). New uploads get
// /api/storage/public/<key> instead, but links already saved in this format must keep working.
export function publicProductImageUrl(req, assetId) {
  return `${req.protocol}://${req.get("host")}/api/storage/product-images/${assetId}`;
}

export async function upload(req, res) {
  const purpose = req.body.purpose || "general";
  const isPublic = PUBLIC_PURPOSES.includes(purpose);
  if (isPublic && req.user.role !== ROLES.ADMIN) throw new HttpError(403, "Only admins can upload website photos.");
  if (isPublic && !IMAGE_TYPES.includes(req.file?.mimetype)) throw new HttpError(400, "Website photos must be image files.");

  // Uploads are always unattached; linking to a request happens in request.service, scoped to the owner.
  const asset = await uploadFileToStorage(req.file, { ownerId: req.user.id, purpose });
  const body = await serializeFileAsset(asset);
  // Public photos get their permanent address; the signed link in `url` would expire after STORAGE_SIGNED_URL_TTL.
  if (isPublic) body.url = publicUrlForKey(`${req.protocol}://${req.get("host")}`, asset.key);
  res.status(201).json(body);
}

// Permanent address for a public photo: redirect to a fresh signed link. Cached for less than the link's lifetime.
export async function publicFile(req, res) {
  const key = req.params[0];
  if (!isPublicKey(key)) throw new HttpError(404, "File not found.");
  res.set({ "Cache-Control": "public, max-age=300", "Cross-Origin-Resource-Policy": "cross-origin" });
  res.redirect(302, await signedUrlForKey(key));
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
