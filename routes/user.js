const express = require("express");
const {
    handleSignUp,
    handlelogin,
    handleLogout,
} = require("../controller/user");

const router = express.Router();

router.post("/", handleSignUp);
router.post("/login", handlelogin);
router.post("/logout", handleLogout);
router.get("/logout", handleLogout);

module.exports = router;
