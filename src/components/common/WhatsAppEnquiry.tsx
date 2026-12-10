import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send, X } from "lucide-react";
import whatsappIcon from "@/assets/whatsapp.svg";
import { useWhatsAppNumber } from "@/features/cms/websiteContact";
import { PhoneInput } from "./PhoneInput";
import "./WhatsAppEnquiry.css";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-brand-100 bg-white px-3 py-2 text-base sm:text-sm font-normal text-slate-800 hover:border-brand-200";

/** Floating WhatsApp button with a short form that opens a pre-filled WhatsApp chat. */
export function WhatsAppEnquiry() {
  const [open, setOpen] = useState(false);
  const number = useWhatsAppNumber();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <div className="relative">
        <span className="whatsapp-ring" aria-hidden="true" />
        <span className="whatsapp-ring" aria-hidden="true" />
        <button
          ref={buttonRef}
          type="button"
          aria-label="Chat with us on WhatsApp"
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Chat on WhatsApp"
          onClick={() => setOpen((value) => !value)}
          className="relative grid size-12 cursor-pointer place-items-center rounded-full bg-[#25d366] shadow-lg hover:bg-[#1ebe5b]"
        >
          {/* Icon: Font Awesome Free (CC BY 4.0), shown in white. */}
          <img src={whatsappIcon} alt="" className="size-6 brightness-0 invert" />
        </button>
      </div>
      {open && <WhatsAppPanel number={number} onClose={close} />}
    </>
  );
}

/** Small popup above the button. The rest of the page stays usable. */
function WhatsAppPanel({ number, onClose }: { number: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const message = [
      "Hello, I have a query.",
      "",
      "Name: " + value("name"),
      "Email: " + value("email"),
      "Contact: " + value("phone"),
      "Query: " + value("query"),
    ].join("\n");
    window.open(
      "https://wa.me/" + number + "?text=" + encodeURIComponent(message),
      "_blank",
      "noopener,noreferrer",
    );
    onClose();
  };

  return (
    <div
      ref={ref}
      role="dialog"
      tabIndex={-1}
      data-lenis-prevent
      aria-labelledby="whatsapp-dialog-title"
      onKeyDown={(event) => {
        // Escape inside the country list only closes the list.
        const inCountryList = (event.target as HTMLElement).closest(".iti__dropdown-content");
        if (event.key === "Escape" && !inCountryList) onClose();
      }}
      className="fixed right-4 bottom-21 max-h-[calc(100dvh-6.5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto overscroll-contain rounded-2xl border border-brand-100 bg-white shadow-2xl sm:right-6"
    >
      <div className="p-4">
        <div className="flex items-start justify-between gap-4">
          <h2 id="whatsapp-dialog-title" className="text-lg font-semibold text-brand-900">
            Chat on WhatsApp
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-slate-500 hover:bg-brand-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-xs leading-5 text-slate-600">
          Fill in your details and we will continue the conversation on WhatsApp.
        </p>
        <form onSubmit={send} className="mt-3 space-y-2.5">
          <label className="block text-xs font-semibold text-brand-900">
            Name
            <input name="name" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your name" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Email
            <input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" className={inputClass} />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Contact number
            <PhoneInput name="phone" required className={inputClass} fullscreenPopup={false} />
          </label>
          <label className="block text-xs font-semibold text-brand-900">
            Your query
            <textarea name="query" required maxLength={1000} rows={3} placeholder="How can we help you?" className={inputClass + " resize-y"} />
          </label>
          <button
            type="submit"
            disabled={!number}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#128c4a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f773f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={18} aria-hidden="true" />
            Send message
          </button>
          {!number && (
            <p role="alert" className="text-sm text-red-700">
              WhatsApp is not available yet.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
