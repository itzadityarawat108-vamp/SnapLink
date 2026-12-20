const { getUser } = require("../services/auth");

async function restrictToLoggedinUserOnly(req, res, next) {
    const userUid = req.cookies?.uid;

    if (!userUid) {
        if (req.headers.accept && req.headers.accept.includes("application/json")) {
            return res.status(401).json({ error: "Authentication required" });
        }
        return res.redirect("/login");
    }

    const user = await getUser(userUid);

    if (!user) {
        res.clearCookie("uid");
        if (req.headers.accept && req.headers.accept.includes("application/json")) {
            return res.status(401).json({ error: "Session expired" });
        }
        return res.redirect("/login");
    }

    req.user = user;
    return next();
}

async function checkAuth(req, res, next) {
    const userUid = req.cookies?.uid;
    const user = userUid ? await getUser(userUid) : null;
    req.user = user;
    return next();
}

module.exports = {
    restrictToLoggedinUserOnly,
    checkAuth,
};
