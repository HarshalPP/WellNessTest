import http from "http";
import dotenv from "dotenv"
import app from "./app.js"
dotenv.config();
import connectDB from "./src/v1/api/config/database.js";



const PORT = process.env.PORT || 5000;
const server = http.createServer(app);


// Connect to the database

connectDB().then(() => {
    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}).catch((error) => {
    console.error("Failed to connect to the database:", error.message);
    process.exit(1); // Exit the process with failure
})
