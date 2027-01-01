import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { apiBaseUrl, apiUrl } from "../../../utils/api.js";
import {
    fetchCachedJson,
    getCachedJson,
    invalidateCacheTopics,
} from "../../../utils/apiCache.js";
import { getCurrentUser } from "../../../utils/cookiesUtils.js";
import {
    createCoalescedTask,
    subscribeAuthUserUpdated,
    useLiveUpdates,
} from "../../../utils/liveUpdates.js";

function mapTemplateRow(event) {
    return {
        id: event.id,
        eventName: event.event_name,
        eventDate: event.event_date,
        fileName: event.certificate_template
            ? event.certificate_template.split("/").pop()
            : "Template unavailable",
        certificateTemplate: event.certificate_template,
        certificatesSent: Number(event.certificates_sent || 0),
        attendeesCount: Number(event.attendees_count || 0),
        eligibleAttendeesCount: Number(
            event.eligible_attendees_count ?? event.attendees_count ?? 0
        ),
    };
}

/**
 * Loads approved event certificate templates, keeps them synced via SSE,
 * and manages attendee certificate email delivery.
 */
export function useCertificateTemplates() {
    const location = useLocation();
    const [user, setUser] = useState(() => getCurrentUser());
    const userIdRef = useRef(user?.id);
    userIdRef.current = user?.id;

    const initialEventsUrl = apiUrl(
        `/api/certificates/events?requested_by_user_id=${user?.id || ""}`
    );
    const initialCachedEvents = getCachedJson(initialEventsUrl);

    const [templates, setTemplates] = useState(() =>
        Array.isArray(initialCachedEvents?.events)
            ? initialCachedEvents.events.map(mapTemplateRow)
            : []
    );
    const [isLoading, setIsLoading] = useState(() => initialCachedEvents === null);
    const [error, setError] = useState("");

    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const selectedTemplateIdRef = useRef(null);
    selectedTemplateIdRef.current = selectedTemplate?.id || null;

    const [recipientPayload, setRecipientPayload] = useState(null);
    const [isLoadingRecipients, setIsLoadingRecipients] = useState(false);
    const [recipientsError, setRecipientsError] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [sendOutcome, setSendOutcome] = useState(null);
    const [highlightedTemplateIds, setHighlightedTemplateIds] = useState(() => new Set());
    const lastHighlightNonceRef = useRef(null);
    const highlightClearTimerRef = useRef(null);
    const scrolledHighlightNonceRef = useRef(null);

    useEffect(() => {
        return () => {
            if (highlightClearTimerRef.current) {
                clearTimeout(highlightClearTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        return subscribeAuthUserUpdated((nextUser) => {
            setUser(nextUser || getCurrentUser());
        });
    }, []);

    const fetchApprovedEvents = useMemo(
        () =>
            createCoalescedTask(async ({ silent = false } = {}) => {
                const targetUrl = apiUrl(
                    `/api/certificates/events?requested_by_user_id=${userIdRef.current || ""}`
                );
                try {
                    if (!silent && getCachedJson(targetUrl) === null) {
                        setIsLoading(true);
                        setError("");
                    }

                    const data = await fetchCachedJson(targetUrl, {
                        topics: ["events", "certificates", "attendance", "users"],
                        force: silent,
                    });

                    setError("");
                    setTemplates(
                        (Array.isArray(data.events) ? data.events : []).map(mapTemplateRow)
                    );
                } catch (fetchError) {
                    if (!silent) {
                        setTemplates([]);
                        setError(fetchError.message || "Failed to load approved events.");
                    }
                } finally {
                    if (!silent) {
                        setIsLoading(false);
                    }
                }
            }),
        []
    );

    const loadRecipients = useCallback(async (eventId, { force = false } = {}) => {
        if (!eventId) return;
        const targetUrl = apiUrl(
            `/api/certificates/event/${eventId}/recipients?requested_by_user_id=${userIdRef.current || ""}`
        );
        try {
            if (getCachedJson(targetUrl) === null) {
                setIsLoadingRecipients(true);
            }
            setRecipientsError("");

            const data = await fetchCachedJson(targetUrl, {
                topics: ["events", "certificates", "attendance", "students"],
                ttlMs: 30_000,
                force,
            });

            setRecipientPayload(data);
        } catch (fetchError) {
            setRecipientsError(fetchError.message || "Failed to load event attendees.");
        } finally {
            setIsLoadingRecipients(false);
        }
    }, []);

    useEffect(() => {
        void fetchApprovedEvents({ silent: false });
    }, [fetchApprovedEvents, user?.id]);

    const handleCertificatesLiveUpdate = useCallback(() => {
        void fetchApprovedEvents({ silent: true });
        if (selectedTemplateIdRef.current) {
            void loadRecipients(selectedTemplateIdRef.current, { force: true });
        }
    }, [fetchApprovedEvents, loadRecipients]);

    useLiveUpdates(["events", "certificates", "attendance", "users"], handleCertificatesLiveUpdate);

    const handleViewTemplate = useCallback((template) => {
        if (!template.certificateTemplate) {
            return;
        }

        const fileUrl = template.id
            ? apiUrl(`/api/events/${template.id}/document/certificate_template`)
            : template.certificateTemplate.startsWith("http")
              ? template.certificateTemplate
              : `${apiBaseUrl}${template.certificateTemplate}`;

        window.open(fileUrl, "_blank", "noopener,noreferrer");
    }, []);

    const handleOpenSendModal = useCallback(
        (template) => {
            setSelectedTemplate(template);
            setRecipientPayload(null);
            setRecipientsError("");
            setSendOutcome(null);
            void loadRecipients(template.id);
        },
        [loadRecipients]
    );

    const handleCloseSendModal = useCallback(() => {
        if (isSending) return;
        setSelectedTemplate(null);
        setRecipientPayload(null);
        setRecipientsError("");
        setSendOutcome(null);
    }, [isSending]);

    const handleSendCertificates = useCallback(
        async ({ resend = false } = {}) => {
            if (!selectedTemplate?.id || isSending) return;

            try {
                setIsSending(true);
                setSendOutcome(null);
                setRecipientsError("");

                const response = await fetch(
                    apiUrl(`/api/certificates/event/${selectedTemplate.id}/send`),
                    {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            requested_by_user_id: userIdRef.current,
                            resend,
                        }),
                    }
                );
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to send certificates.");
                }

                setSendOutcome(data);
                invalidateCacheTopics(["certificates", "events"]);
                await Promise.all([
                    loadRecipients(selectedTemplate.id, { force: true }),
                    fetchApprovedEvents({ silent: true }),
                ]);
            } catch (sendError) {
                setRecipientsError(sendError.message || "Failed to send certificates.");
            } finally {
                setIsSending(false);
            }
        },
        [fetchApprovedEvents, isSending, loadRecipients, selectedTemplate?.id]
    );

    useEffect(() => {
        const highlight = location.state?.highlight;
        if (!highlight?.nonce || highlight.nonce === lastHighlightNonceRef.current) {
            return;
        }

        lastHighlightNonceRef.current = highlight.nonce;
        let resolvedIds = Array.isArray(highlight.ids)
            ? highlight.ids.map(Number).filter(Number.isFinite)
            : [];

        if (resolvedIds.length === 0 && highlight.kind === "missing-templates") {
            resolvedIds = templates
                .filter((tpl) => !tpl.certificateTemplate)
                .map((tpl) => Number(tpl.id));
        }

        if (highlightClearTimerRef.current) {
            clearTimeout(highlightClearTimerRef.current);
        }
        setHighlightedTemplateIds(new Set(resolvedIds));
        highlightClearTimerRef.current = setTimeout(() => {
            setHighlightedTemplateIds(new Set());
        }, 5000);
    }, [location.state, templates]);

    useEffect(() => {
        const nonce = location.state?.highlight?.nonce;
        if (
            highlightedTemplateIds.size === 0 ||
            isLoading ||
            scrolledHighlightNonceRef.current === nonce
        ) {
            return;
        }

        const match = templates.find((tpl) =>
            highlightedTemplateIds.has(Number(tpl.id))
        );
        if (match) {
            scrolledHighlightNonceRef.current = nonce;
            requestAnimationFrame(() => {
                const el = document.querySelector(
                    `[data-certificate-event-id="${match.id}"]`
                );
                el?.scrollIntoView({ behavior: "smooth", block: "center" });
            });
        }
    }, [highlightedTemplateIds, templates, isLoading, location.state]);

    return {
        templates,
        highlightedTemplateIds,
        isLoading,
        error,
        handleViewTemplate,
        selectedTemplate,
        recipientPayload,
        isLoadingRecipients,
        recipientsError,
        isSending,
        sendOutcome,
        handleOpenSendModal,
        handleCloseSendModal,
        handleSendCertificates,
    };
}
