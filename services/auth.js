const crypto = require("crypto");
const Session = require("../models/session");
const User = require("../models/user_signup");

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== "string") return false;
    // Support legacy plaintext records created before hashing was added
    if (!storedHash.includes(":")) {
        return password === storedHash;
    }
    const [salt, keyHex] = storedHash.split(":");
    if (!salt || !keyHex) return false;
    const keyBuffer = Buffer.from(keyHex, "hex");
    const derivedBuffer = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

async function setUser(token, user) {
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await Session.findOneAndUpdate(
        { token },
        { token, userId: user._id, expiresAt },
        { upsert: true, returnDocument: "after" }
    );
}

async function getUser(token) {
    if (!token) return null;
    try {
        const session = await Session.findOne({
            token,
            expiresAt: { $gt: new Date() },
        });
        if (!session) return null;
        const user = await User.findById(session.userId).select("-password").lean();
        return user || null;
    } catch {
        return null;
    }
}

async function removeUser(token) {
    if (!token) return;
    try {
        await Session.deleteOne({ token });
    } catch {
        // Ignore cleanup errors on logout
    }
}

module.exports = {
    SESSION_TTL_MS,
    hashPassword,
    verifyPassword,
    setUser,
    getUser,
    removeUser,
};
