import "./Login.css";
import schoolImg from "../../assets/images/school_img.png";
import { useLoginAuth } from "./hooks/useLoginAuth.js";
import LoginForm from "./components/LoginForm.jsx";
import ResetPasswordForm from "./components/ResetPasswordForm.jsx";

function Login() {
    const auth = useLoginAuth();

    return (
        <div className="login-card">
            {/* LOGIN LEFT */}
            <div className="login-left">
                <img
                    className="login-left-photo"
                    src={schoolImg}
                    alt="WIS Building"
                />
            </div>

            {/* LOGIN RIGHT */}
            <div className="login-form-container">
                {auth.isResetMode ? (
                    <ResetPasswordForm
                        resetEmail={auth.resetEmail}
                        onChangeEmail={auth.setResetEmail}
                        error={auth.error}
                        isResetting={auth.isResetting}
                        onSubmit={auth.handleForgotPasswordSubmit}
                        onBack={auth.exitResetMode}
                    />
                ) : (
                    <LoginForm
                        email={auth.email}
                        onChangeEmail={auth.setEmail}
                        loginPassword={auth.loginPassword}
                        onChangePassword={auth.setLoginPassword}
                        showPassword={auth.showPassword}
                        onTogglePassword={auth.toggleShowPassword}
                        error={auth.error}
                        successMessage={auth.successMessage}
                        isLoading={auth.isLoading}
                        onSubmit={auth.handleSubmit}
                        onForgotPassword={auth.enterResetMode}
                    />
                )}
            </div>
        </div>
    );
}

export default Login;
