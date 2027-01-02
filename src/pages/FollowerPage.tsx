import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonContent,
  IonIcon,
  IonHeader,
  IonInput,
  IonItem,
  IonItemGroup,
  IonList,
  IonModal,
  IonNote,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react'
import { chevronBack, notifications, notificationsOutline } from 'ionicons/icons'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'

import CamperRefresher from '../components/CamperRefresher'
import PostCard, { dayNumber } from '../components/PostCard'
import InstallHint from '../components/InstallHint'
import NewsletterCard from '../components/NewsletterCard'
import NewsletterHint from '../components/NewsletterHint'
import TimelineDots from '../components/TimelineDots'
import { Windowed, WindowedList } from '../components/Windowed'
import { isNativeApp } from '../lib/platform'
import { useTimeline } from '../lib/useTimeline'
import '../pages/FeedPage.css'
import { followerApi, type FollowerFeed } from '../lib/follower'
import { useCardPresenter } from '../lib/modal'
import type { FeedPost } from '../lib/updates'
import './FeedPage.css'
import './LoginPage.css'
import PageSpinner from '../components/PageSpinner'
import LocationSheet from '../components/LocationSheet'
import type { RoutePoint } from '../lib/route'
import { COFFEE_URL, INSTAGRAM_URL } from '../lib/social'
import { useFreshSignedUrls } from '../lib/freshUrls'

const RouteMap = lazy(() => import('../components/RouteMap'))

/** Ansicht für Familie und Freunde – ohne Konto, nur über den Secret Link. */
const FollowerPage = ({ token }: { token: string }) => {
  const api = useMemo(() => followerApi(token), [token])
  const [presentToast] = useIonToast()
  const [data, setData] = useState<FollowerFeed | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Standard ist das Tagebuch; die Route öffnet sich über den Karten-Knopf oben rechts
  const [newsletterOpen, setNewsletterOpen] = useState(false)
  /** null = Abo-Stand noch nicht geprüft */
  const [subscribed, setSubscribed] = useState<boolean | null>(null)
  const [tab, setTabState] = useState<'feed' | 'karte'>(() => (window.location.hash === '#route' ? 'karte' : 'feed'))
  const feedScroll = useRef(0)
  const [askName, setAskName] = useState(false)
  const namePresenter = useCardPresenter(askName)
  const [selected, setSelected] = useState<RoutePoint | null>(null)
  const timeline = useTimeline((data?.posts ?? []).map((p) => p.id))

  /** Wechsel Tagebuch ↔ Route; die Scroll-Position im Tagebuch bleibt erhalten. */
  const setTab = (next: 'feed' | 'karte') => {
    const content = timeline.contentRef.current
    if (next === 'karte' && tab === 'feed' && content) {
      void content.getScrollElement().then((el) => (feedScroll.current = el.scrollTop))
    }
    setTabState(next)
    if (next === 'feed') setTimeout(() => void timeline.contentRef.current?.scrollToPoint(0, feedScroll.current, 0), 60)
  }
  // geteilter Link (…#p-<id>): einmal zum Beitrag springen
  const jumped = useRef(false)
  useEffect(() => {
    const id = window.location.hash.match(/^#p-([0-9a-f-]{36})$/)?.[1]
    if (!data || !id || jumped.current) return
    jumped.current = true
    setTimeout(() => void timeline.jumpTo(id), 400)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  const [name, setName] = useState('')
  const [pending, setPending] = useState<(() => Promise<unknown>) | null>(null)

  const load = useCallback(async () => {
    try {
      setData(await api.feed())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [api])
  // signierte Bild-Adressen (1 h) frisch halten, sonst «?» bei lange offenem Tab
  useFreshSignedUrls(load)

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (data?.trip.title) document.title = `${data.trip.title} · Little Footnotes`
  }, [data?.trip.title])

  const toast = (message: string, color: 'success' | 'danger' | 'medium' = 'success') =>
    presentToast({ message, duration: 2500, position: 'top', color })

  /** Führt eine Aktion aus; fragt beim ersten Mal nach dem Namen. */
  const withName = async (action: () => Promise<unknown>) => {
    if (!data?.follower) {
      setPending(() => action)
      setAskName(true)
      return
    }
    try {
      await action()
      await load()
    } catch (e) {
      toast((e as Error).message, 'danger')
    }
  }

  const join = async () => {
    try {
      await api.join(name.trim())
      setAskName(false)
      if (pending) await pending()
      setPending(null)
      await load()
    } catch (e) {
      toast((e as Error).message, 'danger')
    }
  }

  if (error && !data)
    return (
      <IonPage className="no-save">
        <IonContent className="ion-padding">
          <div className="login">
            <h1>Little Footnotes</h1>
            <IonText color="danger">
              <p>{error}</p>
            </IonText>
            <p>Frag die Reisenden nach einem neuen Link.</p>
          </div>
        </IonContent>
      </IonPage>
    )

  if (!data)
    return (
      <IonPage className="no-save">
        <IonContent>
          <PageSpinner />
        </IonContent>
      </IonPage>
    )

  const start = data.trip.starts_on ?? data.posts.at(-1)?.published_at
  const card = (post: FeedPost, i: number) => (
    <Windowed key={post.id} id={post.id} eager={i < 3}>
    <PostCard
      post={post}
      onPlace={(p) => {
        const point = data.route.find((r) => r.id === p.checkin_id)
        if (!point) return
        setTab('karte')
        setSelected(point)
      }}
      day={dayNumber(post.published_at, data?.trip.starts_on ?? data?.posts.at(-1)?.published_at)}
      mode="follower"
      onReact={(postId, emoji) => void withName(() => api.react(postId, emoji))}
      onReply={(postId, body, isPrivate) =>
        withName(async () => {
          await api.reply(postId, body, isPrivate)
          toast(isPrivate ? 'Antwort privat an die Reisenden gesendet' : 'Antwort gesendet')
        })
      }
    />
    </Windowed>
  )

  // pro Ort das neueste Foto als Marker (ohne Routenbilder)
  const photos: Record<string, string> = {}
  for (const p of data.posts) {
    const hit = p.blocks.find((b) => b.kind === 'photo' && b.mediaUrl && !b.route)
      const url = hit?.thumbUrl ?? hit?.mediaUrl
    if (p.checkin_id && url && !photos[p.checkin_id]) photos[p.checkin_id] = url
  }

  return (
    <IonPage className="no-save">
      <IonHeader>
        <IonToolbar>
          {tab === 'karte' && (
            <IonButtons slot="start">
              <IonButton onClick={() => setTab('feed')} aria-label="Zurück zum Tagebuch">
                <IonIcon slot="start" icon={chevronBack} />
                Tagebuch
              </IonButton>
            </IonButtons>
          )}
          <IonTitle>{tab === 'karte' ? 'Route' : data.trip.title}</IonTitle>
          {tab === 'feed' && (
            <IonButtons slot="end">
              {/* Glocke: Updates per E-Mail abonnieren (ausgefüllt, wenn schon abonniert). Die Karte öffnet sich über
                  den Ort an einem Beitrag – darum hier kein eigenes Karten-Symbol. */}
              <IonButton
                onClick={() => setNewsletterOpen(true)}
                aria-label={subscribed ? 'Updates per E-Mail – abonniert' : 'Updates per E-Mail abonnieren'}
              >
                <IonIcon slot="icon-only" icon={subscribed ? notifications : notificationsOutline} />
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
        {tab === 'feed' && data.posts.length > 0 && (
          <IonToolbar className="timeline-toolbar">
            <TimelineDots posts={data.posts} activeId={timeline.activeId} start={start} onSelect={(p) => void timeline.jumpTo(p.id)} />
          </IonToolbar>
        )}
      </IonHeader>
      <IonContent ref={timeline.contentRef} className={tab === 'karte' ? undefined : 'lf-column'} scrollY={tab !== 'karte'} scrollEvents onIonScroll={timeline.onScroll} color="light">
        {tab === 'karte' ? (
          <Suspense fallback={null}>
            <RouteMap points={data.route} photos={photos} onSelect={setSelected} focus={selected} />
          </Suspense>
        ) : (
          <>
            <CamperRefresher onRefresh={() => load()} />
            <InstallHint who="follower" />
            <NewsletterHint subscribed={subscribed} onSubscribe={() => setNewsletterOpen(true)} />
            {data.posts.length === 0 && (
              <IonCard>
                <IonCardContent>Noch keine Beiträge. Schau bald wieder vorbei!</IonCardContent>
              </IonCard>
            )}
            <WindowedList suspended={newsletterOpen || askName}>{data.posts.map(card)}</WindowedList>

            <p className="ion-text-center">
              <IonButton fill="clear" size="small" onClick={() => setNewsletterOpen(true)}>
                <IonIcon slot="start" icon={subscribed ? notifications : notificationsOutline} />
                {subscribed ? 'Updates per E-Mail verwalten' : 'Updates per E-Mail erhalten'}
              </IonButton>
            </p>
            {!isNativeApp() && (
              <p className="ion-text-center">
                Little Footnotes ist kostenlos und ohne Werbung.{' '}
                <a href={COFFEE_URL} target="_blank" rel="noreferrer">
                  ☕ Kaffee spendieren
                </a>
              </p>
            )}
            <p className="ion-text-center">
              <IonNote>
                Mit Little Footnotes geteilt · privat per Link ·{' '}
                <a href={`${import.meta.env.BASE_URL}datenschutz`}>Datenschutz</a> ·{' '}
                <a href={`${import.meta.env.BASE_URL}impressum`}>Impressum</a> ·{' '}
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                  Instagram
                </a>
              </IonNote>
            </p>
          </>
        )}

        {/* Newsletter als Blatt von unten; bleibt eingehängt, damit die Glocke den Abo-Stand kennt */}
        <IonModal
          isOpen={newsletterOpen}
          onDidDismiss={() => setNewsletterOpen(false)}
          breakpoints={[0, 0.75, 1]}
          initialBreakpoint={0.75}
          keepContentsMounted
          className="newsletter-sheet"
        >
          <IonContent color="light">
            <NewsletterCard token={token} toast={toast} onStatus={setSubscribed} />
          </IonContent>
        </IonModal>

        <IonModal isOpen={askName} presentingElement={namePresenter} onDidDismiss={() => setAskName(false)}>
          <IonHeader>
            <IonToolbar>
              <IonButtons slot="start">
                <IonButton onClick={() => setAskName(false)}>Abbrechen</IonButton>
              </IonButtons>
              <IonTitle>Wie heisst du?</IonTitle>
              <IonButtons slot="end">
                <IonButton strong disabled={!name.trim()} onClick={() => void join()}>
                  Weiter
                </IonButton>
              </IonButtons>
            </IonToolbar>
          </IonHeader>
          <IonContent color="light">
            <IonList inset>
              <IonItemGroup>
                <IonItem>
                  <IonInput
                    autocapitalize="words"
                    label="Dein Name"
                    placeholder="Vorname"
                    maxlength={40}
                    value={name}
                    className="ion-text-end"
                    onIonInput={(e) => setName(String(e.detail.value ?? ''))}
                    onKeyDown={(e) => e.key === 'Enter' && name.trim() && void join()}
                  />
                </IonItem>
              </IonItemGroup>
            </IonList>
            <IonNote className="list-footnote">
              Damit die Reisenden wissen, wer reagiert. Ein Vorname genügt – kein Konto, kein Passwort.
            </IonNote>
          </IonContent>
        </IonModal>
        <LocationSheet
          point={selected}
          points={data.route}
          posts={data.posts}
          start={data.trip.starts_on}
          mode="follower"
          onClose={() => setSelected(null)}
          onNavigate={setSelected}
        />
      </IonContent>
    </IonPage>
  )
}

export default FollowerPage
