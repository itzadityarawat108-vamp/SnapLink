const express = require("express");
const URLModel = require("../models/user");
const { getBaseUrl } = require("../controller/functions");

const router = express.Router();

router.get("/", async (req, res) => {
    const baseUrl = getBaseUrl(req);

    if (!req.user) {
        return res.render("home", {
            user: null,
            urls: [],
            id: null,
            baseUrl,
            error: null,
            success: null,
            formValues: {},
        });
    }

    const allurls = await URLModel.find({ createdBy: req.user._id })
        .sort({ createdAt: -1 })
        .lean();

    const createdId = req.query.created || null;
    const validCreatedId =
        createdId && allurls.some((u) => u.shortId === createdId) ? createdId : null;
    const successMessage = req.query.deleted
        ? "Short link deleted successfully."
        : null;

    return res.render("home", {
        user: req.user,
        urls: allurls,
        id: validCreatedId,
        baseUrl,
        error: null,
        success: successMessage,
        formValues: {},
    });
});

router.get("/signup", (req, res) => {
    if (req.user) return res.redirect("/");
    return res.render("signup", {
        user: null,
        error: null,
        values: {},
    });
});

router.get("/login", (req, res) => {
    if (req.user) return res.redirect("/");
    return res.render("login", {
        user: null,
        error: null,
        values: {},
    });
});

module.exports = router;
