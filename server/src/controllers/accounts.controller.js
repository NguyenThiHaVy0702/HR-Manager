import bcrypt from "bcrypt";
import AccountsRepository from "../repositories/accounts.repository.js";
import UserRepository from "../repositories/user.repository.js";
import RolesRepository from "../repositories/roles.repository.js";
import UsersRolesRepository from "../repositories/users_roles.repository.js";
import {UsersRolesService} from "../services/users_roles.service.js";
import {LEVEL_FIVE_ROLE, LEVEL_FOUR_ROLE} from "../consts/globalConstants.js";

const accountsRepository = new AccountsRepository();
const userRepository = new UserRepository();
const rolesRepository = new RolesRepository();
const usersRolesRepository = new UsersRolesRepository();
const usersRoleService = new UsersRolesService();

class AccountController {
    getPaginatedAccounts = async (req, res) => {
        try {
            const {sortBy, sortOrder, search, deleted, is_active} = req.query;
            const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
            const page = Math.max(1, parseInt(req.query.page, 10) || 1);

            let isActive = null;
            if (is_active === "1" || is_active === "true") isActive = 1;
            else if (is_active === "0" || is_active === "false") isActive = 0;

            const result = await accountsRepository.getPaginated({
                page,
                limit,
                sortBy,
                sortOrder,
                search: search || null,
                deleted: deleted || "active",
                isActive,
            });

            return res.status(200).json({
                message: "Accounts retrieved successfully",
                data: result.accounts,
                meta: result.meta,
            });
        } catch (err) {
            return res.status(500).json({
                message: err.message || "Failed to retrieve accounts",
            });
        }
    };

    getAccountById = async (req, res) => {
        try {
            const id = parseInt(req.params.id, 10);
            if (!id) {
                return res.status(400).json({message: "Invalid account id"});
            }

            const account = await accountsRepository.getAccountById({account_id: id});
            if (!account) {
                return res.status(404).json({message: "Account not found"});
            }

            return res.status(200).json({
                message: "Account retrieved successfully",
                data: account,
            });
        } catch (err) {
            return res.status(500).json({
                message: err.message || "Failed to retrieve account",
            });
        }
    };

    createAccount = async (req, res) => {
        try {
            const {email, password, name, role, is_active} = req.body;
            if (!email || !password || !name) {
                return res.status(400).json({message: "email, password and name are required"});
            }

            const existing = await accountsRepository.findByEmail(email);
            if (existing) {
                return res.status(409).json({message: "Account with this email already exists"});
            }

            const passwordHash = await bcrypt.hash(password, 10);
            const accountId = await accountsRepository.createOne({
                email,
                passwordHash,
                isActive: is_active ? 1 : 0,
            });

            const userId = await userRepository.linkUser(accountId, name, null);

            if (role) {
                const roleRow = await rolesRepository.getRoleByName(role);
                if (roleRow) {
                    await usersRolesRepository.insertUserRole({
                        user_id: userId,
                        role_id: roleRow.role_id,
                    });
                }
            }

            const account = await accountsRepository.getAccountById({account_id: accountId});

            return res.status(201).json({
                message: "Account created successfully",
                data: account,
            });
        } catch (err) {
            return res.status(500).json({
                message: err.message || "Failed to create account",
            });
        }
    };

    activateAccount = async (req, res) => {
        try {
            const id = parseInt(req.params.id, 10);
            if (!id) return res.status(400).json({message: "Invalid account id"});

            const updated = await accountsRepository.setActive({account_id: id, isActive: 1});
            if (!updated) return res.status(404).json({message: "Account not found"});

            return res.status(200).json({message: "Account activated successfully"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to activate account"});
        }
    };

    deactivateAccount = async (req, res) => {
        try {
            const {roles} = req.user;
            const id = parseInt(req.params.id, 10);
            if (!id) return res.status(400).json({message: "Invalid account id"});

            const [targetAccount, targetRole] = await Promise.all([
                accountsRepository.getAccountById({account_id: id}),
                usersRoleService.getRoleByUserId(id)
            ])
            if (!targetAccount) return res.status(404).json({message: "Account not found"});
            if (!targetRole) return res.status(404).json({message: "Role not found"});
            if (roles[0] === targetRole.role_name || targetRole.role_name === LEVEL_FIVE_ROLE) {
                return res.status(403).json({message: "Role not authorized to do this action"});
            }

            const updated = await accountsRepository.setActive({account_id: id, isActive: 0});
            if (!updated) return res.status(404).json({message: "Account not found"});

            return res.status(200).json({message: "Account deactivated successfully"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to deactivate account"});
        }
    };

    restoreAccount = async (req, res) => {
        try {
            const id = parseInt(req.params.id, 10);
            if (!id) return res.status(400).json({message: "Invalid account id"});

            const restored = await accountsRepository.restoreAccount({account_id: id});
            if (!restored) return res.status(404).json({message: "Account not found"});

            return res.status(200).json({message: "Account restored successfully"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to restore account"});
        }
    };

    updateAccount = async (req, res) => {
        try {
            const id = parseInt(req.params.id, 10);
            if (!id) return res.status(400).json({message: "Invalid account id"});

            const {email, is_active} = req.body;
            const updated = await accountsRepository.updateAccount({
                account_id: id,
                email,
                is_active,
            });
            if (!updated) return res.status(404).json({message: "Account not found or no changes"});

            return res.status(200).json({message: "Account updated successfully"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to update account"});
        }
    };

    deleteAccount = async (req, res) => {
        try {
            const {roles} = req.user;
            console.log(roles);
            const id = parseInt(req.params.id, 10);
            if (!id) return res.status(400).json({message: "Invalid account id"});
            const [targetAccount, targetRole] = await Promise.all([
                accountsRepository.getAccountById({account_id: id}),
                usersRoleService.getRoleByUserId(id)
            ])
            if (!targetAccount) return res.status(404).json({message: "Account not found"});
            if (!targetRole) return res.status(404).json({message: "Role not found"});
            if (roles[0] === targetRole.role_name || targetRole.role_name === LEVEL_FIVE_ROLE) {
                console.log('Go hrere')
                return res.status(403).json({message: "Role not authorized to do this action"});
            }
            console.log('Go hrere1')
            const deleted = await accountsRepository.deleteAccount({account_id: id});
            if (!deleted) return res.status(404).json({message: "Account not found"});

            return res.status(200).json({message: "Account deleted successfully"});
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to delete account"});
        }
    };

    searchAccounts = async (req, res) => {
        try {
            const {q, sortBy, sortOrder, deleted, is_active} = req.query;
            const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
            const page = Math.max(1, parseInt(req.query.page, 10) || 1);

            let isActive = null;
            if (is_active === "1" || is_active === "true") isActive = 1;
            else if (is_active === "0" || is_active === "false") isActive = 0;

            const result = await accountsRepository.getPaginated({
                page,
                limit,
                sortBy,
                sortOrder,
                search: q || null,
                deleted: deleted || "active",
                isActive,
            });

            return res.status(200).json({
                message: "Accounts retrieved successfully",
                data: result.accounts,
                meta: result.meta,
            });
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to search accounts"});
        }
    };

    bulkAction = async (req, res) => {
        try {
            const {action, ids} = req.body;
            if (!Array.isArray(ids) || ids.length === 0) {
                return res.status(400).json({message: "ids must be a non-empty array"});
            }
            const numericIds = ids.map((value) => parseInt(value, 10)).filter(Boolean);
            if (numericIds.length === 0) {
                return res.status(400).json({message: "No valid ids provided"});
            }

            let affected;
            switch (action) {
                case "activate":
                    affected = await accountsRepository.bulkSetActive({
                        accountIds: numericIds,
                        isActive: 1,
                    });
                    break;
                case "deactivate":
                    affected = await accountsRepository.bulkSetActive({
                        accountIds: numericIds,
                        isActive: 0,
                    });
                    break;
                case "delete":
                    affected = await accountsRepository.bulkSoftDelete({accountIds: numericIds});
                    break;
                case "restore":
                    affected = await accountsRepository.bulkRestore({accountIds: numericIds});
                    break;
                default:
                    return res.status(400).json({message: "Unsupported bulk action"});
            }

            return res.status(200).json({
                message: "Bulk action completed",
                affected,
            });
        } catch (err) {
            return res.status(500).json({message: err.message || "Failed to run bulk action"});
        }
    };
}

export default AccountController;
