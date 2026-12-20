const mongoose = require("mongoose");

const urlSchema = new mongoose.Schema(
    {
        shortId: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        redirectURL: {
            type: String,
            required: true,
            trim: true,
        },
        title: {
            type: String,
            trim: true,
            default: "",
        },
        visitHistory: [
            {
                timestamp: { type: Number },
            },
        ],
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            default: null,
        },
    },
    { timestamps: true }
);

const URL = mongoose.model("url", urlSchema);

module.exports = URL;
