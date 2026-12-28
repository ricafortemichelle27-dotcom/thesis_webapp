import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../../../utils/api.js";
import { setCookie } from "../../../utils/cookiesUtils.js";

/**
 * Manages administrator login and password-reset state and API requests.
 */
export function useLoginAuth() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [isResetMode, setIsResetMode] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [isResetting, setIsResetting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccessMessage("");
        setIsLoading(true);

        try {
            const response = await fetch(apiUrl("/api/auth/login"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    email,
                    password: loginPassword,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Invalid email or password.");
                return;
            }

            setCookie("user", data.user, 1);

            if (data.user.role !== "system_admin" && data.user.role !== "event_admin") {
                setError("Invalid user role.");
                return;
            }

            navigate("/dashboard");
        } catch {
            setError("Unable to connect to the server. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleForgotPasswordSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMessage("");
        setIsResetting(true);

        try {
            const response = await fetch(apiUrl("/api/auth/forgot-password"), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: resetEmail,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                setError(data.message || "Unable to reset password.");
                return;
            }

            setEmail(resetEmail);
            setLoginPassword("");
            setIsResetMode(false);
            setSuccessMessage(
                data.message || "A temporary password has been sent to your email address."
            );
        } catch {
            setError("Unable to connect to the server. Please try again.");
        } finally {
            setIsResetting(false);
        }
    };

    const enterResetMode = () => {
        setResetEmail(email);
        setError("");
        setSuccessMessage("");
        setIsResetMode(true);
    };

    const exitResetMode = () => {
        setIsResetMode(false);
        setError("");
    };

    return {
        email,
        setEmail,
        loginPassword,
        setLoginPassword,
        showPassword,
        toggleShowPassword: () => setShowPassword((prev) => !prev),
        error,
        successMessage,
        isLoading,
        isResetMode,
        resetEmail,
        setResetEmail,
        isResetting,
        handleSubmit,
        handleForgotPasswordSubmit,
        enterResetMode,
        exitResetMode,
    };
}
