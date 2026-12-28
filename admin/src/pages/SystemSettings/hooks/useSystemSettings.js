import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentUser, setCookie } from "../../../utils/cookiesUtils.js";
import { apiUrl } from "../../../utils/api.js";
import {
  createCoalescedTask,
  subscribeAuthUserUpdated,
  useLiveUpdates,
} from "../../../utils/liveUpdates.js";
import { getPasswordStrength } from "../utils/passwordStrength.js";

/**
 * Manages administrator profile sync, password changes, and security preferences.
 */
export function useSystemSettings() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [settings, setSettings] = useState({
    autoLogout: currentUser?.auto_logout !== undefined ? Boolean(currentUser.auto_logout) : true,
    loginAlerts: currentUser?.login_alerts !== undefined ? Boolean(currentUser.login_alerts) : true,
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  useEffect(() => {
    return subscribeAuthUserUpdated((nextUser) => {
      const resolvedUser = nextUser || getCurrentUser();
      setCurrentUser(resolvedUser);
      if (resolvedUser) {
        setSettings({
          autoLogout:
            resolvedUser.auto_logout !== undefined
              ? Boolean(resolvedUser.auto_logout)
              : true,
          loginAlerts:
            resolvedUser.login_alerts !== undefined
              ? Boolean(resolvedUser.login_alerts)
              : true,
        });
      }
    });
  }, []);

  const loadUserSettings = useMemo(
    () =>
      createCoalescedTask(async () => {
        const activeUser = currentUserRef.current;
        const userId = activeUser?.id;
        if (!userId) {
          return;
        }

        try {
          const response = await fetch(
            apiUrl(`/api/auth/settings?userId=${userId}`),
            { credentials: "include" }
          );
          const data = await response.json();

          if (!response.ok || !data.settings) {
            return;
          }

          setSettings({
            autoLogout: Boolean(data.settings.autoLogout),
            loginAlerts: Boolean(data.settings.loginAlerts),
          });

          if (data.user) {
            const merged = { ...activeUser, ...data.user };
            const changed = ["fullname", "email", "role", "organization", "status", "auto_logout", "login_alerts"].some(
              (key) => activeUser?.[key] !== merged[key]
            );
            if (changed) {
              setCookie("user", merged, 1);
            }
            setCurrentUser(merged);
          }
        } catch (error) {
          console.error("Failed to load user settings:", error);
        }
      }),
    []
  );

  useEffect(() => {
    void loadUserSettings();
  }, [loadUserSettings, currentUser?.id]);

  const handleSettingsLiveUpdate = useCallback(
    (payload) => {
      const userId = currentUserRef.current?.id;
      if (!userId) return;

      const targetId = payload?.entityId || payload?.userId;
      if (payload?.topic !== "*" && targetId && Number(targetId) !== Number(userId)) {
        return;
      }

      void loadUserSettings();
    },
    [loadUserSettings]
  );

  useLiveUpdates(["settings", "users"], handleSettingsLiveUpdate);

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });

    setMessage({ type: "", text: "" });
  };

  const passwordStrength = getPasswordStrength(passwordData.newPassword);

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      setMessage({ type: "error", text: "Please complete all password fields." });
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setMessage({ type: "error", text: "New password must contain at least 8 characters." });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: "error", text: "New password and confirmation do not match." });
      return;
    }

    try {
      const activeUser = getCurrentUser();

      if (!activeUser) {
        setMessage({ type: "error", text: "You are not logged in. Please log in again." });
        return;
      }

      const response = await fetch(apiUrl("/api/auth/change-password"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          userId: activeUser.id,
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to change password.");
      }

      setCookie("user", {
        ...activeUser,
        must_change_password: 0,
      }, 1);

      setMessage({
        type: "success",
        text: data.message || "Password changed successfully.",
      });

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Unable to change password. Please try again.",
      });
    }
  };

  const handleSettingChange = (setting) => {
    setSettings({
      ...settings,
      [setting]: !settings[setting],
    });
  };

  const persistSettings = async (nextSettings, successText) => {
    const activeUser = getCurrentUser();

    if (!activeUser?.id) {
      setMessage({ type: "error", text: "You are not logged in. Please log in again." });
      return;
    }

    try {
      setIsSavingSettings(true);
      const response = await fetch(apiUrl("/api/auth/settings"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          userId: activeUser.id,
          autoLogout: nextSettings.autoLogout,
          loginAlerts: nextSettings.loginAlerts,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save settings.");
      }

      const updatedUser = {
        ...activeUser,
        auto_logout: nextSettings.autoLogout,
        login_alerts: nextSettings.loginAlerts,
      };
      setCookie("user", updatedUser, 1);
      setCurrentUser(updatedUser);

      setMessage({ type: "success", text: successText });
    } catch (error) {
      setMessage({ type: "error", text: error.message || "Unable to save settings." });
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSaveSettings = () => {
    void persistSettings(settings, "System settings saved to the database.");
  };

  const handleResetSettings = () => {
    const defaultSettings = {
      autoLogout: true,
      loginAlerts: true,
    };
    setSettings(defaultSettings);
    void persistSettings(defaultSettings, "Preferences reset to defaults and saved.");
  };

  const roleLabel =
    currentUser?.role === "system_admin" || currentUser?.role === "system-admin"
      ? "System Admin"
      : "Event Admin";

  return {
    currentUser,
    roleLabel,
    passwordData,
    passwordStrength,
    settings,
    isSavingSettings,
    message,
    handlePasswordChange,
    handleChangePassword,
    handleSettingChange,
    handleSaveSettings,
    handleResetSettings,
  };
}
