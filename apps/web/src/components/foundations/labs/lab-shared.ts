import { useEffect, useState } from 'react'
import type { PracticeAudioEngine } from '@/lib/audio/practice-audio-engine'

/**
 * Observes root <html> .dark class mutations so imperative SVG engines (VexFlow)
 * re-engrave crisply whenever the studio theme toggles.
 */
export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false
    return document.documentElement.classList.contains('dark')
  })

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'))
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return isDark
}

export function playGuitarPitch(audio: PracticeAudioEngine | null, pitch: string | number): void {
  if (!audio) return
  audio.unlock()
  audio.stopAllSounds()
  audio.playGuitarPluck(pitch, 2.2, 0.8)
}

export function playPianoPitch(audio: PracticeAudioEngine | null, midi: number): void {
  if (!audio) return
  audio.unlock()
  audio.stopAllSounds()
  audio.playPianoNote(midi, 1.5, 0.78, midi < 60)
}
