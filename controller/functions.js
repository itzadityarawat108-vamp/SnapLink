const crypto = require("crypto");
const URLModel = require("../models/user");

const RESERVED_ALIASES = new Set([
    "login",
    "signup",
    "logout",
    "analytics",
    "delete",
    "url",
    "user",
    "admin",
    "api",
    "test",
    "static",
]);

function getBaseUrl(req) {
    return `${req.protocol}://${req.get("host")}`;
}

function generateShortId() {
    return crypto.randomBytes(5).toString("base64url").slice(0, 7);
}

function normalizeAndValidateUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") {
        return { error: "Please enter a URL to shorten." };
    }

    let candidate = rawUrl.trim();
    if (!candidate) {
        return { error: "Please enter a URL to shorten." };
    }

    if (!/^https?:\/\//i.test(candidate)) {
        candidate = `https://${candidate}`;
    }

    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            return { error: "Only http:// and https:// URLs are supported." };
        }
        if (!parsed.hostname || !parsed.hostname.includes(".")) {
            // Allow localhost for local testing
            if (parsed.hostname !== "localhost") {
                return { error: "Please enter a valid web address (e.g. https://example.com)." };
            }
        }
        return { url: parsed.toString() };
    } catch {
        return { error: "Please enter a valid web address (e.g. https://example.com)." };
    }
}

async function renderHomeWithError(req, res, statusCode, errorMessage, formValues = {}) {
    const urls = await URLModel.find({ createdBy: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.status(statusCode).render("home", {
        user: req.user,
        urls,
        id: null,
        baseUrl: getBaseUrl(req),
        error: errorMessage,
        success: null,
        formValues,
    });
}

async function handleNewShortURL(req, res) {
    const { url: rawUrl, customAlias, title } = req.body || {};

    const validated = normalizeAndValidateUrl(rawUrl);
    if (validated.error) {
        if (req.headers.accept && req.headers.accept.includes("application/json") && !req.headers.accept.includes("text/html")) {
            return res.status(400).json({ error: validated.error });
        }
        return renderHomeWithError(req, res, 400, validated.error, {
            url: rawUrl || "",
            customAlias: customAlias || "",
            title: title || "",
        });
    }

    let shortId = "";
    const trimmedAlias = (customAlias || "").trim();

    if (trimmedAlias) {
        if (!/^[a-zA-Z0-9_-]{3,30}$/.test(trimmedAlias)) {
            const msg = "Custom alias must be 3–30 characters using only letters, numbers, hyphens, or underscores.";
            return renderHomeWithError(req, res, 400, msg, {
                url: rawUrl || "",
                customAlias: trimmedAlias,
                title: title || "",
            });
        }
        if (RESERVED_ALIASES.has(trimmedAlias.toLowerCase())) {
            const msg = `The alias "${trimmedAlias}" is reserved. Please pick another one.`;
            return renderHomeWithError(req, res, 400, msg, {
                url: rawUrl || "",
                customAlias: trimmedAlias,
                title: title || "",
            });
        }
        const existing = await URLModel.findOne({ shortId: trimmedAlias }).lean();
        if (existing) {
            const msg = `The alias "${trimmedAlias}" is already taken. Try a different one.`;
            return renderHomeWithError(req, res, 409, msg, {
                url: rawUrl || "",
                customAlias: trimmedAlias,
                title: title || "",
            });
        }
        shortId = trimmedAlias;
    } else {
        // Generate unique shortId
        for (let attempt = 0; attempt < 5; attempt++) {
            const candidate = generateShortId();
            const exists = await URLModel.exists({ shortId: candidate });
            if (!exists) {
                shortId = candidate;
                break;
            }
        }
        if (!shortId) {
            shortId = crypto.randomBytes(6).toString("base64url");
        }
    }

    const safeTitle = (title || "").trim().slice(0, 80);

    try {
        await URLModel.create({
            shortId,
            redirectURL: validated.url,
            title: safeTitle,
            visitHistory: [],
            createdBy: req.user._id,
        });
    } catch (err) {
        if (err.code === 11000) {
            return renderHomeWithError(
                req,
                res,
                409,
                `The alias "${shortId}" is already taken. Please try again.`,
                { url: rawUrl || "", customAlias: trimmedAlias, title: safeTitle }
            );
        }
        console.error("Error creating short URL:", err);
        return renderHomeWithError(req, res, 500, "Something went wrong creating your short link. Please try again.");
    }

    if (req.headers.accept && req.headers.accept.includes("application/json") && !req.headers.accept.includes("text/html")) {
        return res.status(201).json({
            id: shortId,
            shortUrl: `${getBaseUrl(req)}/url/${shortId}`,
            redirectURL: validated.url,
        });
    }

    return res.redirect(`/?created=${encodeURIComponent(shortId)}`);
}

async function handleRedirect(req, res) {
    const shortId = req.params.shortId;

    const entry = await URLModel.findOneAndUpdate(
        { shortId },
        { $push: { visitHistory: { timestamp: Date.now() } } },
        { returnDocument: "after" }
    );

    if (!entry) {
        return res.status(404).render("404", {
            user: req.user || null,
            message: `No link was found for "${shortId}". It may have been deleted or mistyped.`,
        });
    }

    return res.redirect(entry.redirectURL);
}

async function handleGetAnalytics(req, res) {
    const shortId = req.params.shortId;
    const entry = await URLModel.findOne({ shortId, createdBy: req.user._id }).lean();

    if (!entry) {
        return res.status(404).json({ error: "Link not found" });
    }

    const visits = Array.isArray(entry.visitHistory) ? entry.visitHistory : [];
    const now = new Date();
    const daily = [];

    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const start = d.getTime();
        const end = start + 86400000;
        const count = visits.filter((v) => v.timestamp >= start && v.timestamp < end).length;
        daily.push({
            label: d.toLocaleDateString("en-US", { weekday: "short" }),
            date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            count,
        });
    }

    const lastVisit = visits.length
        ? Math.max(...visits.map((v) => v.timestamp))
        : null;

    return res.json({
        shortId: entry.shortId,
        shortUrl: `${getBaseUrl(req)}/url/${entry.shortId}`,
        redirectURL: entry.redirectURL,
        title: entry.title || "",
        totalClicks: visits.length,
        createdAt: entry.createdAt,
        lastClickedAt: lastVisit ? new Date(lastVisit).toISOString() : null,
        daily,
    });
}

async function handleDeleteShortURL(req, res) {
    const shortId = req.params.shortId;
    const deleted = await URLModel.findOneAndDelete({ shortId, createdBy: req.user._id });

    if (req.method === "DELETE" || (req.headers.accept && req.headers.accept.includes("application/json") && !req.headers.accept.includes("text/html"))) {
        if (!deleted) {
            return res.status(404).json({ error: "Link not found" });
        }
        return res.json({ deleted: true, shortId });
    }

    return res.redirect("/?deleted=1");
}

module.exports = {
    handleNewShortURL,
    handleRedirect,
    handleGetAnalytics,
    handleDeleteShortURL,
    getBaseUrl,
};
