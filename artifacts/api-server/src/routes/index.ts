import { Router, type IRouter } from "express";
import healthRouter from "./health";
import farmersRouter from "./farmers";
import listingsRouter from "./listings";
import marketRouter from "./market";
import weatherRouter from "./weather";
import impactRouter from "./impact";
import aiRouter from "./ai";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use(farmersRouter);
router.use(listingsRouter);
router.use(marketRouter);
router.use(weatherRouter);
router.use(impactRouter);
router.use(aiRouter);

export default router;
