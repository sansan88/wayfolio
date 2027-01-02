import { IonContent, IonPage } from '@ionic/react'
import { useEffect, useState } from 'react'

import PageSpinner from '../components/PageSpinner'
import { unsubscribeByToken } from '../lib/subscriptions'
import { savedTheme } from './landingI18n'
import './LandingPage.css'

const base = import.meta.env.BASE_URL

/** Abmelden per Link aus der Newsletter-Mail – ohne Login. */
const UnsubscribePage = ({ token }: { token: string }) => {
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null)
  const theme = savedTheme() ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

  useEffect(() => {
    unsubscribeByToken(token)
      .then((trip) => setState({ ok: true, text: `Du bekommst keine E-Mails mehr zu «${trip}».` }))
      .catch((e: Error) => setState({ ok: false, text: e.message }))
  }, [token])

  return (
    <IonPage>
      <IonContent>
        <div className="lp" data-theme={theme}>
          <header className="lp-nav">
            <div className="lp-nav__inner">
              <a className="lp-logo legal-home" href={base}>
                Little Footnotes
              </a>
            </div>
          </header>
          <section className="lp-section lp-final">
            {state === null ? (
              <PageSpinner />
            ) : (
              <>
                <h2>{state.ok ? 'Abgemeldet' : 'Hoppla'}</h2>
                <p className="lp-unsubscribe__text">{state.text}</p>
                <a className="lp-btn lp-btn--primary" href={`${base}abos`}>
                  Meine Abos
                </a>
              </>
            )}
          </section>
        </div>
      </IonContent>
    </IonPage>
  )
}

export default UnsubscribePage
