const crypto = require("crypto");
const User = require("../models/user_signup");
const {
    SESSION_TTL_MS,
    hashPassword,
    verifyPassword,
    setUser,
    removeUser,
} = require("../services/auth");

function createSessionToken() {
    return crypto.randomUUID();
}

const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_TTL_MS,
};

async function handleSignUp(req, res) {
    const name = (req.body?.name || "").trim();
    const email = (req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password || "";

    if (!name || !email || !password) {
        return res.status(400).render("signup", {
            user: null,
            error: "All fields are required.",
            values: { name, email },
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).render("signup", {
            user: null,
            error: "Please enter a valid email address.",
            values: { name, email },
        });
    }

    if (password.length < 6) {
        return res.status(400).render("signup", {
            user: null,
            error: "Password must be at least 6 characters long.",
            values: { name, email },
        });
    }

    try {
        const existingUser = await User.findOne({ email }).lean();
        if (existingUser) {
            return res.status(409).render("signup", {
                user: null,
                error: "An account with this email already exists. Please log in instead.",
                values: { name, email },
            });
        }

        const newUser = await User.create({
            name,
            email,
            password: hashPassword(password),
        });

        const sessionId = createSessionToken();
        await setUser(sessionId, newUser);
        res.cookie("uid", sessionId, COOKIE_OPTIONS);

        return res.redirect("/");
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).render("signup", {
                user: null,
                error: "An account with this email already exists.",
                values: { name, email },
            });
        }
        console.error("Signup error:", err);
        return res.status(500).render("signup", {
            user: null,
            error: "Unable to create your account right now. Please try again.",
            values: { name, email },
        });
    }
}

async function handlelogin(req, res) {
    const email = (req.body?.email || "").trim().toLowerCase();
    const password = req.body?.password || "";

    if (!email || !password) {
        return res.status(400).render("login", {
            user: null,
            error: "Please enter both your email and password.",
            values: { email },
        });
    }

    try {
        const user = await User.findOne({ email });

        if (!user || !verifyPassword(password, user.password)) {
            return res.status(401).render("login", {
                user: null,
                error: "Invalid email or password.",
                values: { email },
            });
        }

        // Upgrade legacy plaintext password to salted scrypt hash on successful login
        if (!user.password.includes(":")) {
            user.password = hashPassword(password);
            await user.save();
        }

        const sessionId = createSessionToken();
        await setUser(sessionId, user);
        res.cookie("uid", sessionId, COOKIE_OPTIONS);

        return res.redirect("/");
    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).render("login", {
            user: null,
            error: "Something went wrong logging you in. Please try again.",
            values: { email },
        });
    }
}

async function handleLogout(req, res) {
    const userUid = req.cookies?.uid;
    if (userUid) {
        await removeUser(userUid);
    }
    res.clearCookie("uid");
    return res.redirect("/login");
}

module.exports = {
    handleSignUp,
    handlelogin,
    handleLogout,
};
