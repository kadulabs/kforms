import type { Banner, FormLook } from '@kaduforms/core'
import { useLayoutEffect } from 'react'

type Colours = Pick<FormLook, 'theme' | 'color' | 'backdrop'>

/** What the styles look at, in `<html>`. Nothing with the look of the university, or with a colour that is still not chosen. */
export function classesOf({ theme, color, backdrop }: Colours): string[] {
  if (!theme || (theme === 'own' && !color)) return []
  const ofBackdrop = theme === 'own' && backdrop && backdrop !== 'soft' ? [`backdrop--${backdrop}`] : []
  return ['themed', `theme--${theme}`, ...ofBackdrop]
}

/** While who calls it is in the page, it has the colours of its form. */
export function useAppliedLook({ theme, color, backdrop }: Colours = {}): void {
  useLayoutEffect(() => {
    const classes = classesOf({
      ...(theme && { theme }),
      ...(color && { color }),
      ...(backdrop && { backdrop }),
    })
    const { classList, style } = document.documentElement
    classList.add(...classes)
    if (theme === 'own' && color) style.setProperty('--brand', color)
    return () => {
      classList.remove(...classes)
      style.removeProperty('--brand')
    }
  }, [theme, color, backdrop])
}

/** What has to be seen of an image, however it is cut. */
export const cropOf = ({ focus }: Pick<Banner, 'focus'>): string =>
  (focus?.split('-') ?? []).map((side) => `crop--${side}`).join(' ')
