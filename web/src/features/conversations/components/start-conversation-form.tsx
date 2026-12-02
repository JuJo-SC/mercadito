"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { submitMessageOnEnter } from "@/features/conversations/lib/submit-message-on-enter";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, MessageCircle, Send } from "lucide-react";

const quickPrompts = [
  { label: "¿Sigue disponible?", text: "¡Hola! ¿Aún la tienes disponible?" },
  { label: "¿Dónde entregas?", text: "Hola, ¿en qué facultad o edificio entregas?" },
  { label: "Trato hoy", text: "¡Hola! Me interesa para entrega hoy en el campus." },
] as const;

export function StartConversationForm({
  listingId,
  sellerId,
  sellerName,
  currentUserId,
  signedIn,
  isDemo,
  compact = false,
}: {
  listingId: string;
  sellerId: string;
  sellerName: string;
  currentUserId: string | null;
  signedIn: boolean;
  isDemo: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messageRequestRef = useRef<{ body: string; id: string } | null>(null);

  if (isDemo) {
    return (
      <p className="notice-contact-note">
        Esta publicación es ficticia; en la demostración no se envían mensajes.
      </p>
    );
  }

  if (!signedIn || !currentUserId) {
    return (
      <div className="notice-contact-gate">
        <p>Inicia sesión con tu cuenta institucional para escribirle a {sellerName}.</p>
        <Link className="text-action" href="/ingresar?returnTo=%2F">
          Acceso institucional
          <ArrowRight aria-hidden="true" size={16} />
        </Link>
      </div>
    );
  }

  if (sellerId === currentUserId) {
    return (
      <p className="notice-contact-note">
        Esta es tu publicación. Los estudiantes interesados pueden escribirte desde aquí.
      </p>
    );
  }

  async function startConversation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = body.trim();
    if (!message || sending) return;
    setSending(true);
    setError("");
    const previousRequest = messageRequestRef.current;
    const request = previousRequest?.body === message
      ? previousRequest
      : { body: message, id: crypto.randomUUID() };
    messageRequestRef.current = request;

    try {
      let response: Response;
      try {
        response = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ listingId, body: message, clientRequestId: request.id }),
        });
      } catch {
        setError("No pudimos confirmar si la pregunta se envió. Comprueba tu conexión y vuelve a intentar con el mismo texto; evitaremos duplicarla.");
        setSending(false);
        return;
      }
      const payload = (await response.json().catch(() => null)) as
        | { conversationId?: string; error?: string }
        | null;
      if (!response.ok || !payload?.conversationId) {
        throw new Error(payload?.error ?? "No pudimos enviar la pregunta. Intenta de nuevo.");
      }
      router.push(`/mensajes/${payload.conversationId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No pudimos enviar la pregunta. Intenta de nuevo.");
      setSending(false);
    }
  }

  const limitId = `first-message-limit-${listingId}`;
  const keyboardHelpId = `first-message-keyboard-help-${listingId}`;
  const errorId = "first-message-error-" + listingId;

  const messageInput = (
    <textarea
      ref={textareaRef}
      id={"first-message-" + listingId}
      aria-describedby={compact ? (error ? errorId : undefined) : limitId + " " + keyboardHelpId}
      value={body}
      onChange={(event) => setBody(event.target.value)}
      onKeyDown={(event) => submitMessageOnEnter(event, sending)}
      placeholder={compact ? "Hola, ¿sigue disponible?" : "¿Sigue disponible? ¿Podemos acordar un lugar para el intercambio?"}
      maxLength={2000}
      rows={compact ? 1 : 2}
      required
    />
  );

  const submitButton = (
    <button
      className={compact ? "notice-contact-send" : "button-ink"}
      type="submit"
      aria-busy={sending}
      disabled={sending || !body.trim()}
    >
      {compact ? (
        <span>{sending ? "Enviando…" : "Enviar"}</span>
      ) : (
        <>
          {sending ? "Enviando…" : "Enviar pregunta"}
          {sending ? null : <Send aria-hidden="true" size={16} strokeWidth={1.8} />}
        </>
      )}
    </button>
  );

  const chips = (
    <div className="notice-contact-chips" role="group" aria-label="Mensajes rápidos">
      {quickPrompts.map((prompt) => (
        <button
          key={prompt.label}
          className="notice-contact-chip"
          type="button"
          onClick={() => {
            setBody(prompt.text);
            textareaRef.current?.focus();
          }}
        >
          {prompt.label}
        </button>
      ))}
    </div>
  );

  return (
    <form className={"notice-contact-form" + (compact ? " is-inline" : "")} onSubmit={startConversation}>
      {!compact ? <h3>Pregunta por esta publicación</h3> : null}
      {compact ? (
        <div className="notice-contact-heading">
          <span className="notice-contact-icon" aria-hidden="true">
            <MessageCircle size={14} strokeWidth={2.2} />
          </span>
          <label htmlFor={"first-message-" + listingId}>Envía un mensaje al vendedor</label>
        </div>
      ) : (
        <label htmlFor={"first-message-" + listingId}>Primer mensaje para {sellerName}</label>
      )}
      {compact ? (
        <>
          <div className="notice-contact-compose">
            {messageInput}
            {submitButton}
          </div>
          {chips}
        </>
      ) : (
        <>
          {chips}
          {messageInput}
          <p className="message-keyboard-hint" id={keyboardHelpId}>
            Enter para enviar · Shift+Enter para otra línea
          </p>
          <div className="notice-contact-foot">
            <div className="notice-contact-meta">
              <p id={limitId}>{body.length}/2,000 caracteres</p>
              <p>Solo texto · pagos fuera de Mercadito</p>
            </div>
            {submitButton}
          </div>
        </>
      )}
      {error ? <p className="thread-error" id={errorId} role="alert">{error}</p> : null}
    </form>
  );
}
