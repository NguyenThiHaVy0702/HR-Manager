import express from "express";
import AccountsController from "../controllers/accounts.controller.js";
import {authenticate} from "../middlewares/authentication.middleware.js";
import {apiRateLimiter} from "../middlewares/rateLimit.middleware.js";
import {LEVEL_FIVE_ROLE, LEVEL_FOUR_ROLE, LEVEL_TWO_ROLE} from "../consts/globalConstants.js";
import {accountStatusMiddleware} from "../middlewares/accountStatus.middleware.js";
import {authorize} from "../middlewares/authorization.middleware.js";
import { registerDTO, createAccountDTO } from "../dtos/account.dto.js";

const router = express.Router();
const accountsController = new AccountsController();

router.use(apiRateLimiter, authenticate, authorize(LEVEL_FIVE_ROLE, LEVEL_FOUR_ROLE), accountStatusMiddleware);

router.get("/accounts", accountsController.getPaginatedAccounts);
router.get("/accounts/search", accountsController.searchAccounts);
router.post("/accounts", createAccountDTO, accountsController.createAccount);
router.post("/accounts/bulk", accountsController.bulkAction);
router.get("/accounts/:id", accountsController.getAccountById);
router.patch("/accounts/:id/activate", accountsController.activateAccount);
router.patch("/accounts/:id/deactivate", accountsController.deactivateAccount);
router.patch("/accounts/:id/restore", accountsController.restoreAccount);
router.patch("/accounts/:id", accountsController.updateAccount);
router.delete("/accounts/:id", accountsController.deleteAccount);

export default router;
