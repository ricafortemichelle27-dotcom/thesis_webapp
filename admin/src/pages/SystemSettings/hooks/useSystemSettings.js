import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentUser, setCookie } from "../../../utils/cookiesUtils.js";
import { apiUrl } from "../../../utils/api.js";
import {
  fetchCachedJson,
  getCachedJson,
  invalidateCacheTopics,
} from "../../../utils/apiCache.js";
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

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const initialCachedTerm = getCachedJson(apiUrl("/api/academic-term"));
  const [academicTerm, setAcademicTerm] = useState(
    () => initialCachedTerm?.term || null
  );
  const [isSavingAcademicTerm, setIsSavingAcademicTerm] = useState(false);
  const [academicTermFeedback, setAcademicTermFeedback] = useState(null);

  useEffect(() => {
    return subscribeAuthUserUpdated((nextUser) => {
      const resolvedUser = nextUser || getCurrentUser();
      setCurrentUser(resolvedUser);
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

  const loadAcademicTerm = useMemo(
    () =>
      createCoalescedTask(async ({ silent = false } = {}) => {
        try {
          const data = await fetchCachedJson(apiUrl("/api/academic-term"), {
            topics: ["academic-term"],
            force: silent,
          });
          if (data && "term" in data) {
            setAcademicTerm(data.term || null);
          }
        } catch (error) {
          console.error("Failed to load academic term settings:", error);
        }
      }),
    []
  );

  useEffect(() => {
    void loadUserSettings();
  }, [loadUserSettings, currentUser?.id]);

  useEffect(() => {
    void loadAcademicTerm({ silent: false });
  }, [loadAcademicTerm]);

  const handleSettingsLiveUpdate = useCallback(
    (payload) => {
      if (payload?.topic === "academic-term" || payload?.topic === "*") {
        void loadAcademicTerm({ silent: true });
      }

      if (payload?.topic === "academic-term") {
        return;
      }

      const userId = currentUserRef.current?.id;
      if (!userId) return;

      const targetId = payload?.entityId || payload?.userId;
      if (payload?.topic !== "*" && targetId && Number(targetId) !== Number(userId)) {
        return;
      }

      void loadUserSettings();
    },
    [loadAcademicTerm, loadUserSettings]
  );

  useLiveUpdates(["settings", "users", "academic-term"], handleSettingsLiveUpdate);

  const handleSaveAcademicTerm = useCallback(
    async ({ schoolYear, semester, startDate, endDate }) => {
      try {
        setIsSavingAcademicTerm(true);
        setAcademicTermFeedback(null);

        const response = await fetch(apiUrl("/api/academic-term"), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requested_by_user_id: currentUserRef.current?.id,
            schoolYear,
            semester,
            startDate,
            endDate,
          }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to save academic term settings.");
        }

        setAcademicTerm(data.term || null);
        setAcademicTermFeedback({
          type: "success",
          message: data.message || "School Year and Semester settings saved.",
        });
        invalidateCacheTopics([
          "academic-term",
          "events",
          "students",
          "attendance",
          "certificates",
        ]);
      } catch (error) {
        setAcademicTermFeedback({
          type: "error",
          message: error.message || "Failed to save academic term settings.",
        });
      } finally {
        setIsSavingAcademicTerm(false);
      }
    },
    []
  );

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

  const isSystemAdmin =
    currentUser?.role === "system_admin" ||
    currentUser?.role === "system-admin" ||
    currentUser?.role === "System Admin";

  const roleLabel = isSystemAdmin ? "System Admin" : "Event Admin";

  return {
    currentUser,
    isSystemAdmin,
    roleLabel,
    passwordData,
    passwordStrength,
    message,
    handlePasswordChange,
    handleChangePassword,
    academicTerm,
    isSavingAcademicTerm,
    academicTermFeedback,
    handleSaveAcademicTerm,
  };
}
