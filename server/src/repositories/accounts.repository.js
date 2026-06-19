import BaseRepository from "./base.repository.js";
import {getPagingMeta} from "../utils/pagination.utils.js";

const ALLOWED_SORT_COLUMNS = ["account_id", "email", "is_active", "created_at", "name"];
const DEFAULT_SORT = "created_at";

class AccountsRepository extends BaseRepository {
    constructor() {
        super("accounts");
    }

    async getPaginated({page = 1, limit = 10, sortBy = DEFAULT_SORT, sortOrder = "desc", search = null, deleted = "active", isActive = null}) {
        const column = ALLOWED_SORT_COLUMNS.includes(sortBy) ? sortBy : DEFAULT_SORT;
        const order = String(sortOrder).toLowerCase() === "asc" ? "ASC" : "DESC";
        const qualifiedColumn = column === "name" ? `u.${column}` : `a.${column}`;

        const safePage = Math.max(1, parseInt(page, 10) || 1);
        const safeLimit = Math.max(1, parseInt(limit, 10) || 10);
        const offset = (safePage - 1) * safeLimit;

        const whereParts = [];
        const params = [];

        if (deleted === "active") whereParts.push("a.is_deleted = 0");
        else if (deleted === "trash") whereParts.push("a.is_deleted = 1");

        if (isActive === 0 || isActive === 1) {
            whereParts.push("a.is_active = ?");
            params.push(isActive);
        }

        if (search) {
            whereParts.push(`(a.email LIKE ? OR u.name LIKE ?)`);
            const term = `%${search}%`;
            params.push(term, term);
        }

        const whereClause = whereParts.length ? `WHERE ${whereParts.join(" AND ")}` : "";

        const [rows] = await this.pool.query(
            `
                SELECT a.account_id,
                       a.email,
                       a.is_active,
                       a.is_deleted,
                       a.created_at,
                       u.user_id,
                       u.name,
                       u.avatar,
                       u.phone_num,
                       u.department_id,
                       d.name                                  AS department_name,
                       GROUP_CONCAT(r.role_name SEPARATOR ',') AS roles
                FROM accounts a
                         LEFT JOIN users u ON u.account_id = a.account_id
                         LEFT JOIN departments d ON u.department_id = d.department_id
                         LEFT JOIN users_roles ur ON ur.user_id = u.user_id
                         LEFT JOIN roles r ON r.role_id = ur.role_id
                    ${whereClause}
                GROUP BY a.account_id
                ORDER BY ${qualifiedColumn} ${order}
                LIMIT ? OFFSET ?
            `,
            [...params, safeLimit, offset],
        );

        const countWhereParts = [];
        const countParams = [];
        if (deleted === "active") countWhereParts.push("a.is_deleted = 0");
        else if (deleted === "trash") countWhereParts.push("a.is_deleted = 1");
        if (isActive === 0 || isActive === 1) {
            countWhereParts.push("a.is_active = ?");
            countParams.push(isActive);
        }
        if (search) {
            countWhereParts.push("(a.email LIKE ? OR u.name LIKE ?)");
            const term = `%${search}%`;
            countParams.push(term, term);
        }
        const countSql = `SELECT COUNT(DISTINCT a.account_id) AS total FROM accounts a LEFT JOIN users u ON u.account_id = a.account_id${countWhereParts.length ? ` WHERE ${countWhereParts.join(" AND ")}` : ""}`;
        const [[{total}]] = await this.pool.query(countSql, countParams);

        const normalized = rows.map((row) => ({
            ...row,
            roles: row.roles ? row.roles.split(",") : [],
        }));

        return {
            accounts: normalized,
            meta: getPagingMeta({page: safePage, limit: safeLimit, total}),
        };
    }

    async getAccountById({account_id}) {
        const [rows] = await this.pool.query(
            `
                SELECT a.account_id,
                       a.email,
                       a.is_active,
                       a.is_deleted,
                       a.created_at,
                       u.user_id,
                       u.name,
                       u.avatar,
                       u.phone_num,
                       u.private_mail,
                       u.address,
                       u.marital_status,
                       u.department_id,
                       d.name                                  AS department_name,
                       GROUP_CONCAT(r.role_name SEPARATOR ',') AS roles
                FROM accounts a
                         LEFT JOIN users u ON u.account_id = a.account_id
                         LEFT JOIN departments d ON u.department_id = d.department_id
                         LEFT JOIN users_roles ur ON ur.user_id = u.user_id
                         LEFT JOIN roles r ON r.role_id = ur.role_id
                WHERE a.account_id = ?
                GROUP BY a.account_id
            `,
            [account_id],
        );

        if (!rows[0]) return null;

        return {
            ...rows[0],
            roles: rows[0].roles ? rows[0].roles.split(",") : [],
        };
    }

    async setActive({account_id, isActive}) {
        const [result] = await this.pool.query(
            "UPDATE accounts SET is_active = ? WHERE account_id = ?",
            [isActive, account_id],
        );
        return result.affectedRows > 0;
    }

    async updateAccount({account_id, email, is_active}) {
        const fields = [];
        const values = [];

        if (email !== undefined) {
            fields.push("email = ?");
            values.push(email);
        }
        if (is_active !== undefined) {
            fields.push("is_active = ?");
            values.push(is_active);
        }

        if (fields.length === 0) return false;

        values.push(account_id);
        const [result] = await this.pool.query(
            `UPDATE accounts SET ${fields.join(", ")} WHERE account_id = ?`,
            values,
        );
        return result.affectedRows > 0;
    }

    async deleteAccount({account_id}) {
        const [result] = await this.pool.query(
            "UPDATE accounts SET is_deleted = 1, is_active = 0 WHERE account_id = ? AND is_deleted = 0",
            [account_id],
        );
        return result.affectedRows > 0;
    }

    async restoreAccount({account_id}) {
        const [result] = await this.pool.query(
            "UPDATE accounts SET is_deleted = 0 WHERE account_id = ?",
            [account_id],
        );
        return result.affectedRows > 0;
    }

    async createOne({email, passwordHash, role, isActive}) {
        const [result] = await this.pool.query(
            "INSERT INTO accounts (email, password, is_active) VALUES (?, ?, ?)", [email, passwordHash, isActive]
        );
        return result.insertId;
    }

    async findByEmail(email) {
        const [[row]] = await this.pool.query(
            "SELECT account_id, email FROM accounts WHERE email = ?",
            [email],
        );
        return row || null;
    }

    async bulkSetActive({accountIds, isActive}) {
        if (!accountIds?.length) return 0;
        const placeholders = accountIds.map(() => "?").join(",");
        const [result] = await this.pool.query(
            `UPDATE accounts SET is_active = ? WHERE account_id IN (${placeholders}) AND is_deleted = 0`,
            [isActive, ...accountIds],
        );
        return result.affectedRows;
    }

    async bulkSoftDelete({accountIds}) {
        if (!accountIds?.length) return 0;
        const placeholders = accountIds.map(() => "?").join(",");
        const [result] = await this.pool.query(
            `UPDATE accounts SET is_deleted = 1, is_active = 0 WHERE account_id IN (${placeholders}) AND is_deleted = 0`,
            accountIds,
        );
        return result.affectedRows;
    }

    async bulkRestore({accountIds}) {
        if (!accountIds?.length) return 0;
        const placeholders = accountIds.map(() => "?").join(",");
        const [result] = await this.pool.query(
            `UPDATE accounts SET is_deleted = 0 WHERE account_id IN (${placeholders})`,
            accountIds,
        );
        return result.affectedRows;
    }

    async assignRole({user_id, role_id}) {
        const [result] = await this.pool.query(
            "INSERT INTO users_roles (user_id, role_id) VALUES (?, ?)", [user_id, role_id],
        );
        return result.affectedRows > 0;
    }

    async insertVerificationToken({id, token, expiredDate}) {
        const [result] = await this.pool.query(
            "UPDATE accounts SET verification_token = ?, verification_expire = ? WHERE account_id = ?", [token, expiredDate, id]
        );
        return result.affectedRows;
    }

    async insertVerificationTokenToResetPassword({email, token, expiredDate}) {
        const [result] = await this.pool.query(
            "UPDATE accounts SET reset_password_token = ?, reset_password_expired_at = ? WHERE email = ?", [token, expiredDate, email],
        );
        return result.affectedRows;
    }
}

export default AccountsRepository;
