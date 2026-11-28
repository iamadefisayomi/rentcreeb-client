const isDev = process.env.NODE_ENV === "development";

export function errorMessage(
  msg: string | Error | unknown
): { success: boolean; message: string | null | undefined | any; data: any | null } {
  const message =
    msg instanceof Error
      ? msg.message
      : typeof msg === "string"
      ? msg
      : "An unknown error occurred";

  const payload = {
    success: false,
    message,
    data: null,
  };

  if (isDev) console.error("[ERROR]", payload);

  return payload;
}

/** ---------------- Environment Constants ---------------- */
export const NEXT_PUBLIC_BASE_URL = isDev
  ? "http://localhost:3000"
  : "https://www.rentcreeb.com";

// The separate rentcreeb_server (socket.io) was retired: everything goes through the RentCreeb backend (lib/backend.ts).
/**
 * The RentCreeb backend's public API, for the few requests the browser makes straight to it (public, cacheable
 * reference data such as Nigeria locations). Set NEXT_PUBLIC_RENTCREEB_API_URL to point the site elsewhere.
 */
export const PUBLIC_API_URL = `${(process.env.NEXT_PUBLIC_RENTCREEB_API_URL || (isDev ? "http://localhost:4000" : "https://rentcreeb-backend-v1.onrender.com")).replace(/\/+$/, "")}/api/v1`;
