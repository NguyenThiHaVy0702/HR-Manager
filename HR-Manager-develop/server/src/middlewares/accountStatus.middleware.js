import AuthenticationRepository from "../repositories/authentication.repository.js";

const authRepository = new AuthenticationRepository();

export const accountStatusMiddleware = async (req, res, next) => {
    try {
        if (!req.user?.user_id) {
            return res.status(401).json({message: 'Unauthenticated'});
        }
        const isActive = await authRepository.getActiveStatusByUserId(req.user.user_id);
        if (isActive !== 1) {
            return res.status(401).json({message: 'Your account is not found or is deactivated'});
        }
        next();
    } catch (e) {
        return res.status(500).json({message: e.message, status: 'error'});
    }
};
