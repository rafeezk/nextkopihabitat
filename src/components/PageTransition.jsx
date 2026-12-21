
import { useEffect, useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";

const TRANSITION_DURATION = 1000;

export default function PageTransition({ children }) {
  const location = useLocation();

  const [displayedPath, setDisplayedPath] = useState(
    location.pathname
  );

  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (location.pathname === displayedPath) {
      return;
    }

    setIsTransitioning(true);

    const timer = setTimeout(() => {
      window.scrollTo(0, 0);
      setDisplayedPath(location.pathname);
      setIsTransitioning(false);
    }, TRANSITION_DURATION);

    return () => clearTimeout(timer);
  }, [location.pathname, displayedPath]);

  return (
    <>
      {isTransitioning ? <LoadingScreen /> : children}
    </>
  );
}
