import { Router } from "express";
const router = Router();


// Auth //
import User from "./routes/authRoutes/auth.routes.js"


// RoutineRef //

import Routine from "./routes/routineRoutes/routinePre.routes.js"


// Auth Middleware //
router.use("/auth" ,  User)


// Routine Middleware //

router.use("/Routine" , Routine)
export default router;