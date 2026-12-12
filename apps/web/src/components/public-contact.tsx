"use client";
/* Formulário de contato nas páginas públicas (sem login). */
import { ContactForm } from "./contact";

export function PublicContact() {
  return <ContactForm signedIn={false} />;
}
