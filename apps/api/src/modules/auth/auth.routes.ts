import { Router } from "express";
import { loginSchema, registerSchema } from "@potafo/shared";
import { validate, authenticate, authorize } from "../../shared/middleware.js";
import * as authController from "./auth.controller.js";

const router = Router();

router.post("/login", validate(loginSchema), authController.login);
router.post(
  "/register",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  validate(registerSchema),
  authController.register
);
router.get("/me", authenticate, authController.getMe);

export default router;
