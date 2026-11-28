import LegalDocument from "@/components/LegalDocument";
import { TERMS } from "@/lib/legal";

/** Terms of Service: the same text as the RentCreeb app (lib/legal.ts). */
export default function TermsPage() {
  return <LegalDocument doc={TERMS} />;
}
