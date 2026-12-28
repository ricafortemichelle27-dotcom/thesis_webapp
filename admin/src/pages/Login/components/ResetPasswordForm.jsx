/**
 * Renders the administrator forgot-password form.
 */
function ResetPasswordForm({
    resetEmail,
    onChangeEmail,
    error,
    isResetting,
    onSubmit,
    onBack,
}) {
    return (
        <form
            className="login-form"
            onSubmit={onSubmit}
        >
            <h2 className="text-greeting">
                Reset Password
            </h2>

            <p className="text-instruction">
                Enter your registered administrator email address and we will send
                you a temporary password so you can log back in.
            </p>

            {error && (
                <p className="login-error">
                    {error}
                </p>
            )}

            <div className="input-login-container">
                <input
                    className="input-login"
                    type="email"
                    placeholder="Registered Email Address"
                    value={resetEmail}
                    onChange={(e) => onChangeEmail(e.target.value)}
                    required
                />
            </div>

            <button
                type="submit"
                className="login-button"
                disabled={isResetting}
            >
                {isResetting ? "Sending..." : "Send Temporary Password"}
            </button>

            <button
                type="button"
                className="forgot-password-button"
                onClick={onBack}
            >
                Back to Log In
            </button>
        </form>
    );
}

export default ResetPasswordForm;
