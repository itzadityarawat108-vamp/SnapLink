const mongoose = require("mongoose");

async function connectMongodb(url) {
    try {
        await mongoose.connect(url);
        console.log("MongoDB Connected");
    } catch (error) {
        console.error("MongoDB Error:", error.message);
        throw error;
    }
}

module.exports = {
    connectMongodb,
};
