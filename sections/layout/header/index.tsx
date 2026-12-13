import useResponsive from "@/hooks/useResponsive";
import DesktopHeader from "./DesktopHeader";
import MobileHeader from "./MobileHeader";

export default function Header() {
  // The full top menu needs about 1100px; below that (tablets too) the compact header is used.
  const deviceType = useResponsive(1100);

  if (deviceType === null) return null;

  return deviceType === "desktop" ? <DesktopHeader /> : <MobileHeader />;
}