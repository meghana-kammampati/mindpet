import crypto from "crypto";

function getAesKey() {
  const raw = (process.env.ENCRYPTION_KEY || "").trim();
  if (!raw) {
    throw new Error(
      "ENCRYPTION_KEY is missing from .env. Add a 64-character hex string to encrypt journal and chat entries."
    );
  }
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptText(plaintext) {
  if (plaintext === null || plaintext === undefined) return null;
  const text = String(plaintext);
  if (text.length === 0) return "";
  const key = getAesKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptText(payload) {
  if (payload === null || payload === undefined) return null;
  if (payload === "") return "";
  const parts = String(payload).split(":");
  if (parts.length !== 3) {
    return payload;
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = getAesKey();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
