import {
    FontAwesomeIcon,
    faEye,
    faEyeSlash,
} from "../../../utils/icons.js";

/**
 * Renders the administrator sign-in form.
 */
function LoginForm({
    email,
    onChangeEmail,
    loginPassword,
    onChangePassword,
    showPassword,
    onTogglePassword,
    error,
    successMessage,
    isLoading,
    onSubmit,
    onForgotPassword,
}) {
    return (
        <form
            className="login-form"
            onSubmit={onSubmit}
        >
            {/* Header */}
            <h2 className="text-greeting">
                Welcome!
            </h2>

            <p className="text-instruction">
                Please log in with your account credentials to securely access
                the Biometric Event Attendance Management System
                <br />
                and manage events, attendance records, and system information.
            </p>

            {/* Error / Success Messages */}
            {error && (
                <p className="login-error">
                    {error}
                </p>
            )}

            {successMessage && (
                <p className="login-success">
                    {successMessage}
                </p>
            )}

            {/* Inputs */}
            <div className="input-login-container">
                {/* Email */}
                <input
                    className="input-login"
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => onChangeEmail(e.target.value)}
                    required
                />

                {/* Password */}
                <div className="password-login-wrapper">
                    <input
                        className="input-login password-login-input"
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        value={loginPassword}
                        onChange={(e) => onChangePassword(e.target.value)}
                        required
                    />

                    <button
                        type="button"
                        className="password-visibility-button"
                        onClick={onTogglePassword}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        title={showPassword ? "Hide password" : "Show password"}
                    >
                        <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
                    </button>
                </div>
            </div>

            {/* Login Button */}
            <button
                type="submit"
                className="login-button"
                disabled={isLoading}
            >
                {isLoading ? "Logging in..." : "Log In"}
            </button>

            <button
                type="button"
                className="forgot-password-button"
                onClick={onForgotPassword}
            >
                Forgot password?
            </button>
        </form>
    );
}

export default LoginForm;
