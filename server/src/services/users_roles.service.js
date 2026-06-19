import RolesRepository from "../repositories/roles.repository.js";
import UsersRolesRepository from "../repositories/users_roles.repository.js";

const rolesRepository = new RolesRepository()
const usersRolesRepository = new UsersRolesRepository();

export class UsersRolesService {
    getRoleByUserId = async (userId) => {
        try {
            const userRole = await usersRolesRepository.getUserRoleId(userId);
            if (!userRole) {
                throw new Error("No userRole found");
            }
            const role = await rolesRepository.getRoleById(userRole.role_id);
            if (!role) {
                throw new Error("No role found");
            }
            return role;
        } catch (error) {
            throw new Error(error);
        }

    }
}