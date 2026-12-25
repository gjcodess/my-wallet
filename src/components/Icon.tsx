import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export function Icon({
  name,
  size = 20,
  color = "#121a2d",
  strokeWidth = 1.9,
}: {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const renderPaths = () => {
    switch (name) {
      case "home":
        return (
          <>
            <Path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z" />
            <Path d="M9.5 20.5V15h5v5.5" />
          </>
        );
      case "wallet":
        return (
          <>
            <Path d="M4.5 6h14A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A2.5 2.5 0 0 1 6.5 4H17" />
            <Path d="M15 11h5v4h-5a2 2 0 0 1 0-4Z" />
          </>
        );
      case "leather-wallet":
        return (
          <>
            <Path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5Z" />
            <Path d="M8 6V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 5v1" />
            <Path d="M4 11.5h4.8c1.3 0 1.8 1.6 3.2 1.6s1.9-1.6 3.2-1.6H20" />
          </>
        );
      case "activity":
        return <Path d="M5 19V11M10 19V5M15 19v-6M20 19V8" />;
      case "pie":
        return (
          <>
            <Path d="M11 3a9 9 0 1 0 10 10H11Z" />
            <Path d="M14 3.3a9 9 0 0 1 6.7 6.7H14Z" fill={color} stroke="none" />
          </>
        );
      case "transactions":
        return (
          <>
            <Circle cx="5" cy="6" r="1" fill={color} stroke="none" />
            <Circle cx="5" cy="12" r="1" fill={color} stroke="none" />
            <Circle cx="5" cy="18" r="1" fill={color} stroke="none" />
            <Path d="M9 6h10M9 12h10M9 18h10" />
          </>
        );
      case "settings":
        return (
          <>
            <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
            <Circle cx="16" cy="7" r="2" />
            <Circle cx="8" cy="17" r="2" />
          </>
        );
      case "eye":
        return (
          <>
            <Path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
            <Circle cx="12" cy="12" r="2.5" />
          </>
        );
      case "eye-off":
        return (
          <Path d="m3 3 18 18M10.7 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a15 15 0 0 1-2.1 2.7M6.1 6.1C3.8 7.8 2.5 12 2.5 12s3.5 6 9.5 6a9.3 9.3 0 0 0 3-.5M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        );
      case "plus":
        return <Path d="M12 5v14M5 12h14" />;
      case "swap":
        return (
          <>
            <Path d="M5 8h14M15.5 4.8 19 8l-3.5 3.2" />
            <Path d="M19 16H5M8.5 12.8 5 16l3.5 3.2" />
          </>
        );
      case "arrow-down":
        return <Path d="M12 4v15M6 13l6 6 6-6" />;
      case "arrow-up":
        return <Path d="M12 20V5M6 11l6-6 6 6" />;
      case "arrow-out":
        return <Path d="M7 17 17 7M8 7h9v9" />;
      case "chevron":
        return <Path d="m9 5 7 7-7 7" />;
      case "down":
        return <Path d="m6 9 6 6 6-6" />;
      case "back":
        return <Path d="m15 5-7 7 7 7" />;
      case "more":
        return (
          <>
            <Circle cx="5" cy="12" r="1.2" fill={color} />
            <Circle cx="12" cy="12" r="1.2" fill={color} />
            <Circle cx="19" cy="12" r="1.2" fill={color} />
          </>
        );
      case "close":
        return <Path d="m6 6 12 12M18 6 6 18" />;
      case "check":
        return <Path d="m5 12 4.2 4.2L19 6.5" />;
      case "sun":
        return (
          <>
            <Circle cx="12" cy="12" r="4" />
            <Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        );
      case "moon":
        return <Path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z" />;
      case "lock":
        return (
          <>
            <Rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
            <Path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
          </>
        );
      case "shield":
        return (
          <Path d="M12 3 19.5 6v5.5c0 4.7-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.8-7.5-9.5V6Z" />
        );
      case "cloud":
        return (
          <Path d="M6.5 18a4 4 0 0 1-.4-8A6 6 0 0 1 17.8 9.4 4.3 4.3 0 0 1 17.5 18Z" />
        );
      case "info":
        return (
          <>
            <Circle cx="12" cy="12" r="8.5" />
            <Path d="M12 11v5M12 8v.2" />
          </>
        );
      case "bag":
        return (
          <>
            <Path d="M5.5 8h13l-1 12.5h-11Z" />
            <Path d="M9 9V6.5a3 3 0 0 1 6 0V9" />
          </>
        );
      case "adjust":
        return <Path d="M5 12h14M12 5v14" />;
      case "cup":
        return (
          <Path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5ZM16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
        );
      case "bolt":
        return <Path d="m13 2-7.5 12h6l-1 8L18 10h-6Z" />;
      case "car":
        return (
          <>
            <Path d="M5 16h14l-1.4-5.2A2.5 2.5 0 0 0 15.2 9H8.8a2.5 2.5 0 0 0-2.4 1.8Z" />
            <Path d="M4 16v3h3v-3M17 16v3h3v-3M7.5 13h.1M16.5 13h.1" />
          </>
        );
      case "briefcase":
        return (
          <>
            <Rect x="3.5" y="7" width="17" height="12" rx="2.5" />
            <Path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12h17" />
          </>
        );
      case "gift":
        return (
          <>
            <Rect x="4" y="9" width="16" height="11" rx="2" />
            <Path d="M3.5 9h17v4h-17ZM12 9v11M12 9H8.5a2 2 0 1 1 2-3.2L12 9Zm0 0h3.5a2 2 0 1 0-2-3.2L12 9Z" />
          </>
        );
      case "heart":
        return (
          <Path d="M20.5 8.5c0 5-8.5 10.5-8.5 10.5S3.5 13.5 3.5 8.5A4.3 4.3 0 0 1 12 6a4.3 4.3 0 0 1 8.5 2.5Z" />
        );
      case "search":
        return (
          <>
            <Circle cx="10.5" cy="10.5" r="6.5" />
            <Path d="m16 16 4 4" />
          </>
        );
      case "edit":
        return (
          <>
            <Path d="m14 5 5 5-9.5 9.5H4.5v-5Z" />
            <Path d="m12 7 5 5" />
          </>
        );
      case "trash":
        return (
          <>
            <Path d="M4.5 7h15" />
            <Path d="M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7" />
            <Path d="M6.8 7l.9 11.4c.1.9.8 1.6 1.7 1.6h5.2c.9 0 1.6-.7 1.7-1.6L17.2 7" />
            <Path d="M10.2 11.2v5M13.8 11.2v5" />
          </>
        );
      case "grid":
        return (
          <>
            <Rect x="4" y="4" width="6" height="6" rx="1.5" />
            <Rect x="14" y="4" width="6" height="6" rx="1.5" />
            <Rect x="4" y="14" width="6" height="6" rx="1.5" />
            <Rect x="14" y="14" width="6" height="6" rx="1.5" />
          </>
        );
      case "bank":
        return (
          <Path d="m3 9 9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />
        );
      case "phone":
        return (
          <>
            <Rect x="7" y="2.5" width="10" height="19" rx="2.5" />
            <Path d="M11 18.5h2" />
          </>
        );
      case "cash":
        return (
          <>
            <Rect x="3" y="6" width="18" height="12" rx="2" />
            <Circle cx="12" cy="12" r="2.5" />
            <Path d="M6.5 9v.1M17.5 15v.1" />
          </>
        );
      case "sync":
        return (
          <>
            <Path d="M20 7v5h-5M4 17v-5h5" />
            <Path d="M18.5 12A6.5 6.5 0 0 0 6.7 8M5.5 12a6.5 6.5 0 0 0 11.8 4" />
          </>
        );
      case "grip":
        return (
          <>
            <Circle cx="9" cy="6.5" r="1.2" fill={color} />
            <Circle cx="15" cy="6.5" r="1.2" fill={color} />
            <Circle cx="9" cy="12" r="1.2" fill={color} />
            <Circle cx="15" cy="12" r="1.2" fill={color} />
            <Circle cx="9" cy="17.5" r="1.2" fill={color} />
            <Circle cx="15" cy="17.5" r="1.2" fill={color} />
          </>
        );
      case "backspace":
        return (
          <>
            <Path d="M20 6H9l-6 6 6 6h11a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 20 6Z" />
            <Path d="m11.5 9.5 5 5M16.5 9.5l-5 5" />
          </>
        );
      case "fingerprint":
        return (
          <>
            <Path d="M12 11a1.5 1.5 0 0 1 1.5 1.5c0 2.2-.5 4.2-1.5 6" />
            <Path d="M8.5 11.5A3.5 3.5 0 0 1 15.5 12c0 2.8-.6 5-1.6 7" />
            <Path d="M6 12a6 6 0 0 1 12 0c0 2-.3 4-.9 5.8" />
            <Path d="M4.2 9.8A8.5 8.5 0 0 1 19.8 9.8" />
            <Path d="M8.5 16.5c.3-1.1.5-2.3.5-3.5" />
          </>
        );
      case "cart":
        return (
          <>
            <Path d="M3 4.5h2.2l2 9.5h10.5l2-6.5H6.2" />
            <Circle cx="9" cy="18.5" r="1.5" />
            <Circle cx="16.5" cy="18.5" r="1.5" />
          </>
        );
      case "wifi":
        return (
          <>
            <Path d="M3.5 9.5a12.5 12.5 0 0 1 17 0" />
            <Path d="M6.8 13a8 8 0 0 1 10.4 0" />
            <Path d="M10.1 16.5a3.5 3.5 0 0 1 3.8 0" />
            <Circle cx="12" cy="19.5" r="1" fill={color} />
          </>
        );
      case "wifi-off":
        return (
          <>
            <Path d="m3 3 18 18" />
            <Path d="M3.5 9.5a12.5 12.5 0 0 1 6.2-2.7M14.6 7a12.5 12.5 0 0 1 5.9 2.5" />
            <Path d="M6.8 13a8 8 0 0 1 3.7-1.9M14.9 11.4a8 8 0 0 1 2.3 1.6" />
            <Path d="M10.1 16.5a3.5 3.5 0 0 1 3.8 0" />
            <Circle cx="12" cy="19.5" r="1" fill={color} />
          </>
        );
      case "film":
        return (
          <>
            <Rect x="3.5" y="5" width="17" height="14" rx="2.5" />
            <Path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4" />
          </>
        );
      case "book":
        return (
          <>
            <Path d="M4.5 5.5A2.5 2.5 0 0 1 7 3h12.5v16.5H7a2.5 2.5 0 0 0-2.5 2.5Z" />
            <Path d="M4.5 5.5v14.5M8.5 7.5h7M8.5 11h5" />
          </>
        );
      case "user":
        return (
          <>
            <Circle cx="12" cy="8.5" r="3.5" />
            <Path d="M5 19.5a7 7 0 0 1 14 0" />
          </>
        );
      case "users":
        return (
          <>
            <Circle cx="9" cy="8.5" r="3" />
            <Path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
            <Circle cx="16.5" cy="9.5" r="2.3" />
            <Path d="M15.5 19h5a4 4 0 0 0-3.5-4" />
          </>
        );
      case "trend":
        return (
          <>
            <Path d="m3.5 16.5 5.5-5.5 4 4 7.5-7.5" />
            <Path d="M15 7.5h5.5V13" />
          </>
        );
      case "tag":
        return (
          <>
            <Path d="M4 12V5.5A1.5 1.5 0 0 1 5.5 4H12l8 8-6.5 6.5Z" />
            <Circle cx="8.5" cy="8.5" r="1.2" fill={color} />
          </>
        );
      case "card":
        return (
          <>
            <Rect x="3" y="5.5" width="18" height="13" rx="2.5" />
            <Path d="M3 10h18M7 14.5h3.5" />
          </>
        );
      case "star":
        return (
          <Path d="m12 3.5 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8Z" />
        );
      case "paperclip":
        return (
          <Path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
        );
      case "image":
        return (
          <>
            <Rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <Circle cx="8.5" cy="9.5" r="1.4" fill={color} />
            <Path d="m20.5 15.5-5-5L5 20" />
          </>
        );
      case "camera":
        return (
          <>
            <Path d="M4 8.5A2 2 0 0 1 6 6.5h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
            <Circle cx="12" cy="12.5" r="3.2" />
          </>
        );
      case "download":
        return (
          <>
            <Path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
            <Path d="M4.5 17.5v1A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-1" />
          </>
        );
      case "upload":
        return (
          <>
            <Path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
            <Path d="M4.5 17.5v1A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-1" />
          </>
        );
      case "sparkles":
        return (
          <>
            <Path d="M12 3l1.6 4.8L18.5 9.5l-4.9 1.7L12 16l-1.6-4.8L5.5 9.5l4.9-1.7Z" />
            <Path d="M18.5 15l.7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7Z" />
          </>
        );
      case "clock":
        return (
          <>
            <Circle cx="12" cy="12" r="9" />
            <Path d="M12 7v5l3.2 1.8" />
          </>
        );
      case "palette":
        return (
          <>
            <Path d="M12 3a9 9 0 0 0-9 9 9 9 0 0 0 9 9c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
            <Circle cx="7.5" cy="11.5" r="1" fill={color} />
            <Circle cx="10.5" cy="7.5" r="1" fill={color} />
            <Circle cx="15" cy="8.5" r="1" fill={color} />
          </>
        );
      case "utensils":
        return (
          <>
            <Path d="M5 3v6a3 3 0 0 0 6 0V3M8 3v18" />
            <Path d="M19 21V3a4 4 0 0 0-4 4v5a2 2 0 0 0 2 2h2" />
          </>
        );
      case "fuel":
        return (
          <>
            <Path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15M3 20h13M6.5 7.5h6v4h-6Z" />
            <Path d="M15 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0v-7l-3-3" />
          </>
        );
      case "paw":
        return (
          <>
            <Circle cx="7" cy="9.5" r="1.7" />
            <Circle cx="12" cy="7" r="1.7" />
            <Circle cx="17" cy="9.5" r="1.7" />
            <Path d="M12 12c-3 0-5.5 2.4-5.5 5 0 1.7 1.3 2.8 2.8 2.8 1.1 0 1.8-.5 2.7-.5s1.6.5 2.7.5c1.5 0 2.8-1.1 2.8-2.8 0-2.6-2.5-5-5.5-5Z" />
          </>
        );
      case "plane":
        return (
          <Path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z" />
        );
      case "wrench":
        return (
          <Path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
        );
      case "coin":
        return (
          <>
            <Circle cx="12" cy="12" r="9" />
            <Path d="M12 7v10M14.8 9.2c-.4-.7-1.5-1.2-2.8-1.2-1.7 0-2.8.8-2.8 2s1 1.7 2.8 2 2.8.8 2.8 2-1.1 2-2.8 2c-1.3 0-2.4-.5-2.8-1.2" />
          </>
        );
      case "percent":
        return (
          <>
            <Path d="M19 5 5 19" />
            <Circle cx="7" cy="7" r="2.2" />
            <Circle cx="17" cy="17" r="2.2" />
          </>
        );
      case "cap":
        return (
          <>
            <Path d="m2 10 10-5 10 5-10 5-10-5Z" />
            <Path d="M6 12v5c0 1.4 2.7 3 6 3s6-1.6 6-3v-5M22 10v5" />
          </>
        );
      case "scissors":
        return (
          <>
            <Circle cx="6.5" cy="7" r="2.5" />
            <Circle cx="6.5" cy="17" r="2.5" />
            <Path d="M8.6 8.6 19.5 19M8.6 15.4 19.5 5" />
          </>
        );
      case "receipt":
        return (
          <>
            <Path d="M5 3v18l2.5-1.6L10 21l2-1.6L14 21l2.5-1.6L19 21V3l-2.5 1.6L14 3l-2 1.6L10 3 7.5 4.6Z" />
            <Path d="M9 9h6M9 13h6M9 17h3" />
          </>
        );
      case "dumbbell":
        return (
          <Path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" />
        );
      case "music":
        return (
          <>
            <Path d="M9 18V6l11-2v12" />
            <Circle cx="6.5" cy="18" r="2.5" />
            <Circle cx="17.5" cy="16" r="2.5" />
          </>
        );
      case "gamepad":
        return (
          <>
            <Path d="M6.5 9h11a4 4 0 0 1 3.9 4.8l-.6 2.8A2.5 2.5 0 0 1 16.5 18L15 16H9l-1.5 2a2.5 2.5 0 0 1-4.3-1.4l-.6-2.8A4 4 0 0 1 6.5 9Z" />
            <Path d="M8 11.5v3M6.5 13h3" />
            <Circle cx="15.5" cy="12.2" r="0.8" fill={color} stroke="none" />
            <Circle cx="17.5" cy="13.8" r="0.8" fill={color} stroke="none" />
          </>
        );
      case "shirt":
        return (
          <Path d="M9 4 5.5 5.5 2.5 9l3.2 2.2L7.5 9.5V20h9V9.5l1.8 1.7L21.5 9l-3-3.5L15 4a3 3 0 0 1-6 0Z" />
        );
      case "pill":
        return (
          <>
            <Path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
            <Path d="m8.5 8.5 7 7" />
          </>
        );
      case "droplet":
        return (
          <Path d="M12 3.5S5.5 10.2 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10.2 12 3.5 12 3.5Z" />
        );
      case "bus":
        return (
          <>
            <Rect x="4.5" y="4" width="15" height="14" rx="2.5" />
            <Path d="M4.5 11.5h15M8 18v2M16 18v2" />
            <Circle cx="8.5" cy="15" r="0.9" fill={color} stroke="none" />
            <Circle cx="15.5" cy="15" r="0.9" fill={color} stroke="none" />
          </>
        );
      case "bike":
        return (
          <>
            <Circle cx="6.5" cy="16.5" r="3.5" />
            <Circle cx="17.5" cy="16.5" r="3.5" />
            <Path d="M6.5 16.5 10 9h4l3.5 7.5M10 9 9 6h2M14 9l1-2.5h2M10 16.5h4.5" />
          </>
        );
      case "laptop":
        return (
          <>
            <Rect x="4" y="5" width="16" height="11" rx="2" />
            <Path d="M2 19h20" />
          </>
        );
      case "globe":
        return (
          <>
            <Circle cx="12" cy="12" r="9" />
            <Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </>
        );
      case "award":
        return (
          <>
            <Circle cx="12" cy="8.5" r="5.5" />
            <Path d="M8.5 13.5 7.5 21l4.5-2.3L16.5 21l-1-7.5" />
          </>
        );
      case "tap":
        return (
          <>
            <Path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11" />
            <Path d="M12 10.5a1.5 1.5 0 0 1 3 0V12" />
            <Path d="M15 11.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.2a5.5 5.5 0 0 1-4.3-2.1l-2.3-3a1.5 1.5 0 0 1 2.2-2L9 16" />
            <Path d="M6.2 7.8a5 5 0 0 1 8.6-3.1" opacity="0.7" />
          </>
        );
      default:
        return <Circle cx="12" cy="12" r="6" />;
    }
  };

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {renderPaths()}
    </Svg>
  );
}
