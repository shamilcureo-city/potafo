import { Router } from "express";
import { loginSchema, registerSchema, signupSchema } from "@potafo/shared";
import { validate, authenticate, authorize } from "../../shared/middleware.js";
import * as authController from "./auth.controller.js";

const router = Router();

router.post("/login", validate(loginSchema), authController.login);
router.post("/signup", validate(signupSchema), authController.signup);
router.post(
  "/register",
  authenticate,
  authorize("SUPER_ADMIN", "ADMIN"),
  validate(registerSchema),
  authController.register
);
router.get("/me", authenticate, authController.getMe);

export default router;
