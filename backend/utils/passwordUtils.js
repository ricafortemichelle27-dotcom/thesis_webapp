import bcrypt from "bcryptjs";
import crypto from "crypto";

export const generateTemporaryPassword = () => {
    return crypto.randomBytes(12).toString("base64url");
};

export const hashPassword = async (password) => {
    return await bcrypt.hash(password, 10);
};