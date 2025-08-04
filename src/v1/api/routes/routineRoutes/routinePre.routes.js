import express from 'express'
import {SleepRecords , getTodaySleepData , getSleepHistory} from "../../controllers/RoutinePreferenceController/routinepre.controller.js"

import {protect , authorize , optionalAuth} from "../../middlewares/AuthicationMiddleware.js"
const router = express.Router();


router.post("/SleepRecords" , protect , SleepRecords)
router.get("/getTodaySleepData" , protect , getTodaySleepData)
router.get("/getSleepHistory" ,  protect , getSleepHistory)

export default router;