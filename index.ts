// ============================================
// Supabase Edge Function : Redirect QR Code
// ============================================
// Fichier : supabase/functions/r/index.ts
//
// Déploiement :
//   supabase functions deploy r --no-verify-jwt
//
// L'URL sera : https://<ref>.supabase.co/functions/v1/r/<slug>
//
// Cette fonction intercepte toutes les requêtes vers /functions/v1/r/*
// et redirige vers l'URL de destination trouvée dans la table qr_redirects.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // Extraire le slug du path
  // L'URL complète est : https://<ref>.supabase.co/functions/v1/r/<slug>
  // url.pathname = /functions/v1/r/<slug>
  const pathParts = url.pathname.split("/");
  // pathParts = ["", "functions", "v1", "r", "<slug>"]
  const slug = pathParts.slice(4).join("/"); // supporte les slugs avec /

  if (!slug) {
    return new Response(
      JSON.stringify({ error: "Slug manquant. Utilisez /r/<slug>" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // Chercher la destination dans la table
  const { data, error } = await supabase
    .from("qr_redirects")
    .select("destination_url")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return new Response(
      JSON.stringify({
        error: `Aucune redirection trouvée pour "${slug}"`,
      }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // HTTP 302 Redirect (temporaire) vers la destination
  return Response.redirect(data.destination_url, 302);
});
