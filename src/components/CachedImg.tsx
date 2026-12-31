import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react'

import { useCachedSrc } from '../lib/mediaCache'
import { isNativeApp } from '../lib/platform'

/**
 * <img>, das in der iOS-App aus dem Bild-Speicher kommt (auch offline). Im Browser ein gewöhnliches <img> –
 * dort speichert der Service Worker. `loading="lazy"` gilt auch in der App: geladen wird erst in Bildschirmnähe.
 */
const NativeImg = ({ src, loading, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src?: string }) => {
  const ref = useRef<HTMLImageElement>(null)
  const [near, setNear] = useState(loading !== 'lazy')
  useEffect(() => {
    const el = ref.current
    if (near || !el) return
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [near])
  const cached = useCachedSrc(src, near)
  return <img ref={ref} {...rest} src={cached ?? undefined} />
}

const CachedImg = (props: ImgHTMLAttributes<HTMLImageElement> & { src?: string }) =>
  isNativeApp() ? <NativeImg {...props} /> : <img {...props} />

export default CachedImg
