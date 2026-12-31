// Little Footnotes – Konto löschen
// POST mit der Anmeldung der Person (Authorization: Bearer …) und { confirm: true, keepPosts: boolean }.
// Die Datenbank löscht alles in einem Schritt (public.delete_account), danach entfernt diese Function die Dateien.
// Was dabei liegen bleibt, holt der tägliche Cron-Job nach: { cleanup: true } mit Header «x-newsletter-secret».
//
// verify_jwt ist aus (der Cron-Job hat kein Konto); die Anmeldung wird unten selbst geprüft.
import { createClient } from 'npm:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const BATCH = 100

/** Vorgemerkte Dateien entfernen; erst danach von der Liste nehmen. Liefert die Zahl der entfernten Dateien. */
const cleanup = async (): Promise<number> => {
  let removed = 0
  // Obergrenze gegen Endlosschleifen; ein Rest wartet auf den nächsten Lauf
  for (let round = 0; round < 50; round++) {
    const { data, error } = await admin.from('storage_deletions').select('bucket, path').order('created_at').limit(BATCH)
    if (error) throw new Error(error.message)
    if (!data?.length) break
    for (const bucket of new Set(data.map((d) => d.bucket as string))) {
      const paths = data.filter((d) => d.bucket === bucket).map((d) => d.path as string)
      const { error: gone } = await admin.storage.from(bucket).remove(paths)
      if (gone) throw new Error(gone.message)
      const { error: listed } = await admin.from('storage_deletions').delete().eq('bucket', bucket).in('path', paths)
      if (listed) throw new Error(listed.message)
      removed += paths.length
    }
  }
  return removed
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Methode nicht erlaubt.' }, 405)
  const body = (await req.json().catch(() => ({}))) as { confirm?: unknown; keepPosts?: unknown; cleanup?: unknown }

  if (body.cleanup === true) {
    const given = req.headers.get('x-newsletter-secret') ?? ''
    const { data: allowed } = given ? await admin.rpc('newsletter_check_secret', { p_secret: given }) : { data: false }
    if (!allowed) return json({ error: 'Nicht erlaubt.' }, 403)
    try {
      return json({ removed: await cleanup() })
    } catch (e) {
      console.error('cleanup', (e as Error).message)
      return json({ error: 'Dateien konnten nicht entfernt werden.' }, 500)
    }
  }

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth } = token ? await admin.auth.getUser(token) : { data: { user: null } }
  if (!auth.user) return json({ error: 'Bitte melde dich neu an und versuche es nochmals.' }, 401)
  if (body.confirm !== true || typeof body.keepPosts !== 'boolean') return json({ error: 'Die Bestätigung fehlt.' }, 400)

  const { error } = await admin.rpc('delete_account', { p_user: auth.user.id, p_keep_posts: body.keepPosts })
  if (error) {
    console.error('delete_account', error.code, error.message)
    return json({ error: 'Das Konto konnte nicht gelöscht werden. Es wurde nichts verändert.' }, 500)
  }
  // Das Konto ist weg. Scheitert das Entfernen der Dateien, übernimmt der Cron-Job.
  await cleanup().catch((e) => console.error('cleanup', (e as Error).message))
  return json({ ok: true })
})
