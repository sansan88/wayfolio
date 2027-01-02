import {
  IonApp,
  IonContent,
  IonIcon,
  IonLabel,
  IonPage,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/react'
import { IonReactRouter } from '@ionic/react-router'
import { images, map, newspaper, settingsOutline } from 'ionicons/icons'
import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route } from 'react-router-dom'

import { AuthProvider, useAuth } from './lib/auth'
import { CaptureProvider } from './lib/capture'
import { followerTokenFromPath, postTokenFromPath } from './lib/follower'
import { galleryTokenFromPath } from './lib/gallery'
import { useGlassEffect } from './lib/glassEffect'
import { inviteTokenFromPath } from './lib/members'
import { TripProvider, useTrip } from './lib/trip'
import CreateTripPage from './pages/CreateTripPage'
import FeedPage from './pages/FeedPage'
import GalleryPage from './pages/GalleryPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import TripSettingsPage from './pages/TripSettingsPage'
import PageSpinner from './components/PageSpinner'
import AppStatus from './components/AppStatus'
import UpdateBanner from './components/UpdateBanner'
import { isNativeApp } from './lib/platform'
import { isStandalone } from './lib/pwa'
import { hasPending, useClaimedSubscriptions } from './lib/subscriptions'

const FollowerPage = lazy(() => import('./pages/FollowerPage'))
const SharedPostPage = lazy(() => import('./pages/SharedPostPage'))
const LandingPage = lazy(() => import('./pages/LandingPage'))
const AcceptInvitePage = lazy(() => import('./pages/AcceptInvitePage'))
const SubscriptionsPage = lazy(() => import('./pages/SubscriptionsPage'))
const UnsubscribePage = lazy(() => import('./pages/UnsubscribePage'))
const LegalPage = lazy(() => import('./pages/LegalPage'))
const PublicGalleryPage = lazy(() => import('./pages/PublicGalleryPage'))
const AuthConfirmPage = lazy(() => import('./pages/AuthConfirmPage'))

/** Unterpfad der App, z.B. "/wayfolio" auf GitHub Pages ("" lokal). */
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')
const path = window.location.pathname.slice(basename.length) || '/'

/** Öffentliche Pfade, die ohne Anmeldung funktionieren. */
const followerToken = followerTokenFromPath(window.location.pathname)
const postToken = postTokenFromPath(window.location.pathname)
const inviteToken = inviteTokenFromPath(window.location.pathname)
const galleryToken = galleryTokenFromPath(window.location.pathname)
const wantsLogin = path.startsWith('/login')
/** Anmeldelink aus der E-Mail (token_hash) – funktioniert in jedem Browser */
const authConfirm = path.startsWith('/auth/confirm')
/** «Meine Abos» (Newsletter) – braucht ein Konto, aber keine eigene Reise */
const wantsAbos = path.startsWith('/abos')
/** Abmelden per Link aus der Newsletter-Mail: /abmelden/<token> */
const unsubscribeToken = path.match(/^\/abmelden\/([0-9a-f]{20,})/i)?.[1] ?? null
const legalPage = (['impressum', 'datenschutz', 'hilfe'] as const).find((p) => path.startsWith(`/${p}`)) ?? null

const Loading = () => (
  <IonPage>
    <IonContent>
      <PageSpinner />
    </IonContent>
  </IonPage>
)

const Tabs = () => {
  const lens = useGlassEffect('tabs')
  // IonTabs reicht einen ref auf IonTabBar nicht weiter
  useEffect(() => lens(document.querySelector<HTMLElement>('ion-tab-bar')), [lens])
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/karte" element={<MapPage />} />
        <Route path="/galerie" element={<GalleryPage />} />
        <Route path="/reise" element={<TripSettingsPage />} />
        <Route path="*" element={<Navigate to="/feed" replace />} />
      </IonRouterOutlet>

      <IonTabBar slot="bottom">
        <IonTabButton tab="feed" href="/feed">
          <IonIcon aria-hidden="true" icon={newspaper} />
          <IonLabel>Feed</IonLabel>
        </IonTabButton>
        <IonTabButton tab="karte" href="/karte">
          <IonIcon aria-hidden="true" icon={map} />
          <IonLabel>Karte</IonLabel>
        </IonTabButton>
        <IonTabButton tab="galerie" href="/galerie">
          <IonIcon aria-hidden="true" icon={images} />
          <IonLabel>Galerie</IonLabel>
        </IonTabButton>
        <IonTabButton tab="reise" href="/reise">
          <IonIcon aria-hidden="true" icon={settingsOutline} />
          <IonLabel>Reisen</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  )
}

const SignedIn = () => {
  const { trip, loading } = useTrip()
  const { session } = useAuth()
  // ohne Reise erst zeigen, wenn klar ist, ob ein vorgemerktes Abo eingelöst wurde
  const claimed = useClaimedSubscriptions(trip ? undefined : session?.user.id)
  if (loading || (!trip && claimed === null)) return <Loading />
  if (!trip) return <CreateTripPage />
  return (
    <CaptureProvider>
      <IonReactRouter basename={basename}>
        <Tabs />
      </IonReactRouter>
    </CaptureProvider>
  )
}

// Startseite (Produktseite) – auch für Angemeldete; die installierte App startet direkt im Feed
/** Frisch angemeldet über einen Anmeldelink, der auf der Startseite landet (Token in der Adresse) → direkt in die App */
const cameFromLogin = /(^|[#&?])(access_token|code)=/.test(window.location.hash + window.location.search)
const onLandingRoot = window.location.pathname === import.meta.env.BASE_URL && !isStandalone() && !cameFromLogin

const Root = () => {
  const { session, loading } = useAuth()
  // Abo-Wunsch von der geteilten Reiseseite einlösen – egal in welchem Browser der Anmeldelink geöffnet wurde
  const claimed = useClaimedSubscriptions(session?.user.id)
  if (authConfirm)
    return (
      <Suspense fallback={<Loading />}>
        <AuthConfirmPage />
      </Suspense>
    )
  if (loading) return <Loading />
  // Abo-Bestätigung: auch wenn der Link auf der Startseite gelandet ist
  if (session && (wantsAbos || hasPending() || (claimed ?? 0) > 0))
    return (
      <Suspense fallback={<Loading />}>
        <SubscriptionsPage />
      </Suspense>
    )
  if (session && onLandingRoot && !inviteToken)
    return (
      <Suspense fallback={<Loading />}>
        <LandingPage signedIn />
      </Suspense>
    )
  if (!session) {
    if (inviteToken || wantsLogin || wantsAbos || isNativeApp()) return <LoginPage invite={!!inviteToken} returnHere={wantsAbos} />
    return (
      <Suspense fallback={<Loading />}>
        <LandingPage />
      </Suspense>
    )
  }
  if (inviteToken)
    return (
      <Suspense fallback={<Loading />}>
        <AcceptInvitePage token={inviteToken} />
      </Suspense>
    )
  if (wantsLogin) {
    // Bereits angemeldet: /login nicht im Verlauf lassen
    window.history.replaceState(null, '', `${import.meta.env.BASE_URL}feed`)
  }
  return (
    <TripProvider>
      <SignedIn />
    </TripProvider>
  )
}

/**
 * Follower ohne Konto, die Little Footnotes auf den Home-Bildschirm gelegt haben: die installierte App startet
 * auf der Startseite – dann direkt zu ihrem Reise-Link weiterleiten.
 */
const FOLLOWER_LINK_KEY = 'wayfolio-follower-link'
if (followerToken) {
  try {
    localStorage.setItem(FOLLOWER_LINK_KEY, window.location.pathname)
  } catch {
    /* egal */
  }
} else if (!legalPage && !galleryToken && !postToken && isStandalone()) {
  try {
    const saved = localStorage.getItem(FOLLOWER_LINK_KEY)
    const signedIn = Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))
    if (saved && !signedIn) window.location.replace(saved)
  } catch {
    /* egal */
  }
}

const App = () => (
  <IonApp>
    <AppStatus />
    <UpdateBanner />
    {unsubscribeToken ? (
      <Suspense fallback={<Loading />}>
        <UnsubscribePage token={unsubscribeToken} />
      </Suspense>
    ) : legalPage ? (
      <Suspense fallback={<Loading />}>
        <LegalPage page={legalPage} />
      </Suspense>
    ) : galleryToken ? (
      <Suspense fallback={<Loading />}>
        <PublicGalleryPage token={galleryToken} />
      </Suspense>
    ) : postToken ? (
      <Suspense fallback={<Loading />}>
        <SharedPostPage token={postToken} />
      </Suspense>
    ) : followerToken ? (
      <Suspense fallback={<Loading />}>
        <FollowerPage token={followerToken} />
      </Suspense>
    ) : (
      <AuthProvider>
        <Root />
      </AuthProvider>
    )}
  </IonApp>
)

export default App
