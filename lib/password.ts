import { hash, verify } from "@node-rs/argon2";

export async function hashPassword(password: string): Promise<string> {
  // Use secure parameters: Argon2id, timeCost = 3, memoryCost = 4096 KB, parallelism = 1
  return hash(password, {
    memoryCost: 4096,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(password: string, hashStr: string): Promise<boolean> {
  try {
    return await verify(hashStr, password);
  } catch (err) {
    console.error("Error verifying password:", err);
    return false;
  }
}
