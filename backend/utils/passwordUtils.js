import bcrypt from "bcryptjs";
import crypto from "crypto";

export const generateTemporaryPassword = () => {
    return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
};

export const hashPassword = async (password) => {
    return await bcrypt.hash(password, 10);
};