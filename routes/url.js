const express = require("express");
const {
    handleNewShortURL,
    handleGetAnalytics,
    handleDeleteShortURL,
} = require("../controller/functions");

const router = express.Router();

router.post("/", handleNewShortURL);
router.get("/analytics/:shortId", handleGetAnalytics);
router.post("/delete/:shortId", handleDeleteShortURL);
router.delete("/:shortId", handleDeleteShortURL);

module.exports = router;
