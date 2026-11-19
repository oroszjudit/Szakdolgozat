// hash passwords with Node's built-in scrypt and a random salt per user
// stored format: "scrypt$<salt hex>$<hash hex>"
const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, KEY_LENGTH);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function verifyPassword(password, stored) {
  const [algorithm, salt, hashHex] = String(stored || "").split("$");
  if (algorithm !== "scrypt" || !salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, salt, expected.length);
  return crypto.timingSafeEqual(expected, actual); // compare in constant time, so the timing leaks nothing
}

// a hash of a random password: checking against it takes as long as a real check,
// so a sign-in with an unknown email is not faster than one with a wrong password
const DUMMY_HASH = `scrypt$${"0".repeat(32)}$${"0".repeat(KEY_LENGTH * 2)}`;

// reject the most common passwords even if they pass the other rules
const COMMON = ["password", "password1", "12345678", "123456789", "qwerty123", "qwertyuiop", "iloveyou", "catslock", "abc12345", "11111111"];

// apply the same rules as the sign-up form: 8+ characters, letters and numbers, not a common password
function isStrongPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 128 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password) &&
    !COMMON.includes(password.toLowerCase())
  );
}

module.exports = { hashPassword, verifyPassword, isStrongPassword, DUMMY_HASH };
