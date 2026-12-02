"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, ChevronLeft, ChevronRight, X } from "lucide-react";
import { StartConversationForm } from "@/features/conversations/components/start-conversation-form";
import {
  conditionNames,
  formatListingDate,
  formatPrice,
  fullListingDate,
  type MarketplaceListing,
} from "@/features/listings/lib/listing-presentation";

function thumbUrlFor(url: string) {
  if (url.includes("variant=")) return url;
  return `${url}${url.includes("?") ? "&" : "?"}variant=thumb`;
}

export function ListingDetailDialog({
  listing,
  categoryLabel,
  currentUserId,
  onDismiss,
}: {
  listing: MarketplaceListing;
  categoryLabel: string;
  currentUserId: string;
  onDismiss: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoDialogRef = useRef<HTMLDialogElement>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const hasPhotos = listing.imageUrls.length > 0;
  const multiplePhotos = listing.imageUrls.length > 1;
  const seller = listing.seller.name ?? "Estudiante";
  const price = formatPrice(listing.price, listing.currency);
  const condition = conditionNames[listing.condition] ?? "Condición no indicada";
  const facultyLabel = listing.seller.facultyName?.trim() || "Por confirmar";

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function movePhoto(direction: -1 | 1) {
    setPhotoIndex((current) => (current + direction + listing.imageUrls.length) % listing.imageUrls.length);
  }

  const arrows = multiplePhotos ? (
    <div className="listing-gallery-arrows">
      <button type="button" aria-label="Ver foto anterior" onClick={() => movePhoto(-1)}>
        <ChevronLeft aria-hidden="true" size={20} />
      </button>
      <button type="button" aria-label="Ver foto siguiente" onClick={() => movePhoto(1)}>
        <ChevronRight aria-hidden="true" size={20} />
      </button>
    </div>
  ) : null;

  return (
    <dialog
      ref={dialogRef}
      className={"listing-detail-dialog listing-detail-refined" + (multiplePhotos ? " has-multiple-photos" : "") + (!hasPhotos ? " has-no-photos" : "")}
      aria-labelledby="listing-detail-title"
      onClose={(event) => { if (event.target === event.currentTarget) onDismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
        if (hasPhotos && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
          event.preventDefault();
          event.stopPropagation();
          movePhoto(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <button
        className="listing-detail-close"
        type="button"
        aria-label="Volver al catálogo"
        onClick={() => dialogRef.current?.close()}
      >
        <ArrowLeft className="listing-detail-close-mobile" aria-hidden="true" size={20} strokeWidth={2.1} />
        <X className="listing-detail-close-desktop" aria-hidden="true" size={19} strokeWidth={2} />
      </button>

      <div className="listing-detail-shell" tabIndex={0} role="region" aria-label="Ficha del producto">
        <div className="listing-detail-gallery" aria-label="Fotos del producto">
          {hasPhotos ? (
            <>
              <div className="listing-detail-image-wrap">
                {multiplePhotos ? (
                  <span className="listing-detail-photo-counter" aria-live="polite">
                    {photoIndex + 1} / {listing.imageUrls.length}
                  </span>
                ) : null}
                <button
                  className="listing-detail-photo-button"
                  type="button"
                  aria-label="Ampliar foto del producto"
                  onClick={() => photoDialogRef.current?.showModal()}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Las fotos privadas conservan la sesión y se optimizan para móvil y escritorio. */}
                  <img
                    src={listing.imageUrls[photoIndex]}
                    srcSet={`${thumbUrlFor(listing.imageUrls[photoIndex])} 480w, ${listing.imageUrls[photoIndex]} 1280w`}
                    sizes="(max-width: 760px) 100vw, 480px"
                    alt={"Foto " + (photoIndex + 1) + " de " + listing.title}
                    loading="eager"
                    fetchPriority="high"
                    decoding="auto"
                  />
                </button>
                {arrows}
              </div>

              {multiplePhotos ? (
                <div className="listing-detail-thumbs" role="group" aria-label="Miniaturas de fotos">
                  {listing.imageUrls.map((url, index) => (
                    <button
                      key={url + "-" + index}
                      type="button"
                      className={"listing-detail-thumb" + (index === photoIndex ? " is-active" : "")}
                      aria-label={`Ver foto ${index + 1} de ${listing.imageUrls.length}`}
                      aria-pressed={index === photoIndex}
                      onClick={() => setPhotoIndex(index)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- Miniaturas privadas optimizadas desde la misma ruta de sesión. */}
                      <img src={thumbUrlFor(url)} alt="" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : (
            <div className="listing-detail-no-image">
              <Camera aria-hidden="true" size={28} strokeWidth={1.6} />
              <span>Sin fotos</span>
            </div>
          )}
        </div>

        <div className="listing-detail-scroll" tabIndex={0} role="region" aria-label="Información de la publicación">
          <div className="listing-detail-info">
            <header className="listing-detail-header">
              <h2 id="listing-detail-title">{listing.title}</h2>
              <div className="listing-detail-price-row">
                <p className="listing-detail-price">
                  {price}
                  <span className="listing-detail-currency">{listing.currency}</span>
                </p>
              </div>
              <p className="listing-detail-submeta">
                Publicado el{" "}
                <time dateTime={listing.createdAt} title={fullListingDate(listing.createdAt)}>
                  {formatListingDate(listing.createdAt, true)}
                </time>
                {listing.seller.facultyName ? <> · {listing.seller.facultyName}</> : null}
              </p>
            </header>

            {listing.isDemo ? (
              <p className="listing-detail-demo-note" role="note">
                Publicación ficticia de demostración. No representa una oferta real.
              </p>
            ) : null}

            <div className="listing-detail-section listing-detail-contact">
              <StartConversationForm
                listingId={listing.id}
                sellerId={listing.seller.id}
                sellerName={seller}
                currentUserId={currentUserId}
                signedIn
                isDemo={listing.isDemo}
                compact
              />
            </div>

            <section className="listing-detail-section listing-detail-details" aria-label="Detalles">
              <h3 className="listing-detail-section-title">Detalles</h3>
              <dl className="listing-detail-specs">
                <div className="listing-detail-spec-row">
                  <dt>Estado</dt>
                  <dd>{condition}</dd>
                </div>
                <div className="listing-detail-spec-row">
                  <dt>Categoría</dt>
                  <dd>{categoryLabel}</dd>
                </div>
              </dl>
              {listing.description?.trim() ? (
                <div className="listing-detail-description">
                  <p>{listing.description}</p>
                </div>
              ) : null}
            </section>

            <section className="listing-detail-section listing-detail-seller-section" aria-label="Información del vendedor">
              <div className="listing-detail-seller-head">
                <h3 className="listing-detail-section-title">Información del vendedor</h3>
                <details className="listing-detail-help">
                  <summary aria-label="Información sobre entregas y pagos">?</summary>
                  <div className="listing-detail-help-popover" role="note">
                    <div className="listing-detail-help-header">
                      <strong>Trato entre estudiantes</strong>
                    </div>
                    <p>
                      La entrega y el pago se acuerdan directamente entre ustedes fuera de la plataforma. Mercadito únicamente se encarga de publicar los productos y facilitar el contacto seguro entre miembros de la universidad.
                    </p>
                  </div>
                </details>
              </div>
              <div className="listing-detail-seller-card">
                <span className="listing-detail-seller-avatar" aria-hidden="true">
                  {seller.charAt(0).toUpperCase()}
                </span>
                <div className="listing-detail-seller-copy">
                  <span className="listing-detail-seller-name">{seller}</span>
                  <span className="listing-detail-seller-faculty">{facultyLabel}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {hasPhotos ? (
        <dialog
          ref={photoDialogRef}
          className="listing-photo-lightbox"
          aria-label={"Foto ampliada de " + listing.title}
          onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
          onKeyDown={(event) => {
            // Keep Escape and navigation inside the topmost photo dialog.
            event.stopPropagation();
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              movePhoto(event.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          <button className="listing-detail-close listing-lightbox-close" type="button" aria-label="Cerrar foto ampliada" onClick={() => photoDialogRef.current?.close()}>
            <X aria-hidden="true" size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- La ampliación usa la misma ruta privada de fotos. */}
          <img src={listing.imageUrls[photoIndex]} alt={"Foto " + (photoIndex + 1) + " de " + listing.title} />
          {arrows}
          {multiplePhotos ? <p aria-live="polite">{photoIndex + 1} de {listing.imageUrls.length} fotos</p> : null}
        </dialog>
      ) : null}
    </dialog>
  );
}
