"use client";

import { Copy, MessageCircle, Phone, Send } from "lucide-react";
import { formatPhone, normalizePhone, phoneDigits } from "@/profiles/format";
import { Toast, useToast } from "./toast";

export function ContactActions({ phone, schedule, sticky = false, title = "Связаться" }: {
  phone: string;
  schedule: string;
  sticky?: boolean;
  title?: string;
}) {
  const { message, notify } = useToast();
  const number = normalizePhone(phone);
  const digits = phoneDigits(number);

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(number);
      notify("Номер скопирован");
    } catch {
      notify("Не удалось скопировать номер");
    }
  }

  return (
    <aside className={`contact-panel${sticky ? " contact-rail" : ""}`} aria-label={title}>
      <div className="contact-panel-inner">
        <div className="contact-identity">
          <h2>{title}</h2>
          <button type="button" className="contact-number" aria-label={`Скопировать номер ${formatPhone(number)}`} onClick={copyNumber}>
            {formatPhone(number)} <Copy size={17} aria-hidden="true" />
          </button>
          <p>На связи {schedule}</p>
        </div>
        <div className="contact-buttons">
          <a className="action primary" href={`tel:${number}`}><Phone size={16} aria-hidden="true" />Позвонить</a>
          <div className="messenger-links">
            <a className="action" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} aria-hidden="true" />WhatsApp</a>
            <a className="action" href={`https://t.me/+${digits}`} target="_blank" rel="noopener noreferrer"><Send size={16} aria-hidden="true" />Telegram</a>
          </div>
        </div>
      </div>
      <Toast message={message} />
    </aside>
  );
}
