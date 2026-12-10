"use client";
import { createAuth } from "@desenvolva/kit";

export const { LOCAL_MODE, supabase, getToken, onAuthChange, localSignIn, signOut } = createAuth(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
