import { supabase } from "./supabase";

export interface DraftInput {
  tripId: string
  /** «recap»: Rückblick auf alle Updates seit dem letzten Beitrag (Server lädt Updates und Fotos selbst) */
  mode?: 'post' | 'recap'
  /** vorhandenen Text überarbeiten statt neu schreiben */
  action?: DraftAction
  /** nur bei «rewrite»: was geändert werden soll */
  instruction?: string;
  notes: string;
  title?: string;
  place?: string | null;
  when?: string | null;
  /** neue Fotos aus dem Dialog */
  files?: File[];
  /** bereits hochgeladene Fotos (signierte URLs) beim Bearbeiten */
  urls?: string[];
}

export type DraftAction = 'proofread' | 'shorten' | 'lengthen' | 'rewrite'

export interface Draft {
  title: string;
  text: string;
}

const MAX_IMAGES = 4;
const MAX_SIDE = 1024;

/** Verkleinert ein Bild für Claude (längste Seite 1024 px, JPEG) und gibt Base64 ohne Präfix zurück. */
const toJpegBase64 = async (blob: Blob): Promise<string | null> => {
  try {
    const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    return dataUrl.slice(dataUrl.indexOf(",") + 1);
  } catch {
    return null;
  }
};

/** Entwurf für einen Beitrag von Claude – über die Edge Function «ai-draft», der API-Key bleibt auf dem Server. */
export const draftPost = async (input: DraftInput): Promise<Draft> => {
  const skipImages = input.action === 'proofread' || input.action === 'shorten'
  const blobs: Blob[] = skipImages
    ? []
    : (input.files ?? [])
    .filter((f) => f.type.startsWith("image"))
    .slice(0, MAX_IMAGES);
  for (const url of skipImages ? [] : (input.urls ?? [])) {
    if (blobs.length >= MAX_IMAGES) break;
    try {
      const res = await fetch(url);
      if (res.ok) blobs.push(await res.blob());
    } catch {
      /* Bild auslassen */
    }
  }
  const images = (await Promise.all(blobs.map(toJpegBase64)))
    .filter((d): d is string => !!d)
    .map((data) => ({ data, mediaType: "image/jpeg" }));

  const { data, error } = await supabase.functions.invoke<
    Draft & { error?: string }
  >("ai-draft", {
    body: {
      mode: input.mode ?? 'post',
      action: input.action,
      instruction: input.instruction,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      tripId: input.tripId,
      notes: input.notes,
      title: input.title ?? "",
      place: input.place ?? "",
      when: input.when ?? "",
      images,
    },
  });
  if (error) {
    // Fehlermeldung der Function auslesen, falls vorhanden
    const ctx = (error as { context?: Response }).context;
    let message = "Claude konnte gerade keinen Entwurf schreiben.";
    try {
      const body = ctx ? await ctx.json() : null;
      if (body?.error) message = body.error;
    } catch {
      /* Standardtext */
    }
    throw new Error(message);
  }
  if (!data?.text)
    throw new Error(
      data?.error ?? "Claude konnte gerade keinen Entwurf schreiben.",
    );
  return { title: data.title ?? "", text: data.text };
};

/** Vorlage für einen Beitrag: Claude fasst die Check-ins seit dem letzten Beitrag zusammen. */
export const draftRecap = (tripId: string) => draftPost({ tripId, mode: 'recap', notes: '' })

// ---------------------------------------------------------------------------
// Eigener Schreibstil (profiles.ai_style)
// ---------------------------------------------------------------------------
export const MAX_AI_STYLE = 2000

/**
 * Standard-Schreibstil. Derselbe Text steht als DEFAULT_STYLE in supabase/functions/ai-draft/index.ts –
 * bei Änderungen beide anpassen. Ist im Profil nichts hinterlegt, gilt dieser.
 */
export const DEFAULT_AI_STYLE = `- Deutsch mit Schweizer Rechtschreibung: nie «ß», immer «ss». Anführungszeichen «so».
- Aus Sicht der Reisenden in der Wir-Form (oder Ich-Form, wenn die Stichworte so geschrieben sind), so als würden sie selbst nach Hause schreiben.
- Warm, lebendig und konkret: Sinneseindrücke, kleine Details, ein Gedanke oder Gefühl. Kein Werbe- oder Reiseführer-Ton, keine Floskeln («atemberaubend», «unvergesslich», «ein Traum»), keine Hashtags.
- Höchstens ein bis zwei passende Emojis, gern keines.
- Länge: etwa 60 bis 160 Wörter, in 1 bis 3 kurzen Absätzen. Wenn die Stichworte sehr knapp sind, lieber kürzer.
- Titel: kurz (2 bis 6 Wörter), kein Ortsname allein.`

/** Eigener Schreibstil oder null, wenn der Standard gilt. */
export const loadAiStyle = async (userId: string): Promise<string | null> => {
  const { data, error } = await supabase.from('profiles').select('ai_style').eq('id', userId).maybeSingle()
  if (error) throw new Error('Der Schreibstil konnte nicht geladen werden.')
  return (data?.ai_style as string | null)?.trim() || null
}

/** Schreibstil sichern; leer oder gleich dem Standard = zurück zum Standard (null). */
export const saveAiStyle = async (userId: string, style: string) => {
  const text = style.trim().slice(0, MAX_AI_STYLE)
  const value = !text || text === DEFAULT_AI_STYLE ? null : text
  const { error } = await supabase.from('profiles').update({ ai_style: value }).eq('id', userId)
  if (error) throw new Error('Der Schreibstil konnte nicht gesichert werden.')
  return value
}
