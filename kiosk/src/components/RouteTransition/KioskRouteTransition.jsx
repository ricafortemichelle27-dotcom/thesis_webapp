import { useEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

import backgroundImage from "../../assets/images/background_all.jpg";
import { getRouteTransitionDirection } from "../../utils/routeTransitionOrder.js";

const SLIDE_SETTLE_MS = 340;

/**
 * Dual-layer directional sliding route container with a persistent blurred backdrop
 * so route changes animate smoothly without blank frames or card flicker.
 */
export default function KioskRouteTransition({ renderRoutes }) {
  const location = useLocation();
  const navigationType = useNavigationType();

  const [transition, setTransition] = useState({
    activeLocation: location,
    exitingLocation: null,
    direction: "forward",
    isTransitioning: false,
  });

  if (location.pathname !== transition.activeLocation.pathname) {
    const direction = getRouteTransitionDirection(
      transition.activeLocation.pathname,
      location.pathname,
      navigationType,
    );

    setTransition({
      activeLocation: location,
      exitingLocation: transition.activeLocation,
      direction,
      isTransitioning: true,
    });
  }

  useEffect(() => {
    if (!transition.isTransitioning) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setTransition((current) =>
        current.isTransitioning
          ? {
              ...current,
              exitingLocation: null,
              isTransitioning: false,
            }
          : current,
      );
    }, SLIDE_SETTLE_MS);

    return () => window.clearTimeout(timer);
  }, [
    transition.isTransitioning,
    transition.activeLocation.key,
    transition.activeLocation.pathname,
  ]);

  const activeLayerClass = !transition.isTransitioning
    ? "kiosk-slide-layer-idle"
    : transition.direction === "backward"
      ? "kiosk-slide-layer is-entering-backward"
      : "kiosk-slide-layer is-entering-forward";

  const exitingLayerClass =
    transition.direction === "backward"
      ? "kiosk-slide-layer is-exiting-backward"
      : "kiosk-slide-layer is-exiting-forward";

  return (
    <div className="kiosk-transition-stage">
      <div
        className="kiosk-transition-backdrop"
        style={{ backgroundImage: `url(${backgroundImage})` }}
        aria-hidden="true"
      />

      {transition.exitingLocation && (
        <div
          key={`exit:${transition.exitingLocation.key || transition.exitingLocation.pathname}`}
          className={exitingLayerClass}
          aria-hidden="true"
        >
          {renderRoutes(transition.exitingLocation)}
        </div>
      )}

      <div
        key={`active:${transition.activeLocation.key || transition.activeLocation.pathname}`}
        className={activeLayerClass}
      >
        {renderRoutes(transition.activeLocation)}
      </div>
    </div>
  );
}
